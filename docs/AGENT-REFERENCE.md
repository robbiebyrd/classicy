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

```bash
pnpm add @classicy/classicy @classicy/appearance-platinum
pnpm add react react-dom # for a new app
```

The package was published as `classicy` through 2.x; every specifier is
`@classicy/classicy` now (§5, "Migrating to the scoped packages"). A host that
auto-bumps its dependencies must list every Classicy package it loads
(`@classicy/classicy`, `@classicy/appearance-platinum` and, when it loads it,
`@classicy/appearance-system7`) and move them together. The core and Platinum
exist from 3.0.0, System 7 from 3.5.0.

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
its own `dist/assets/`.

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
build time from the same face list and rule writer: the seventeen faces of
Charcoal (with its 12-pixel strike, `"Charcoal 12"`, plain and bold),
ChicagoFLF, Geneva (with its 10-pixel strike, `"Geneva 10"`, plain and bold),
AppleGaramond, Monaco and VCR OSD Mono, with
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
        ],
    },
})
```

Excluding them means any CommonJS dependency they pull in may then need to be
listed in `optimizeDeps.include`. Bundlers that handle
`new URL(…, import.meta.url)` (a Vite production build, webpack 5, Rollup with a
URL plugin) need no setting; with any other (plain esbuild, Rollup without such
a plugin), copy each package's `dist/assets/` (Platinum's, and System 7's when you load it) next to your bundle,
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
`import '@classicy/classicy/fonts'` is a deprecated no-op (the Platinum
package registers its fonts), and `dist/fonts.css` no longer exists.

**Which format to use.** Each package ships an ES build and a UMD bundle:

| Consumer | Use | It resolves |
|---|---|---|
| A browser app through a bundler (Vite, webpack, esbuild, Rollup) | `import` | `dist/classicy.es.js` |
| A Node server (Next.js, Remix, Astro), ES modules | `import` | `dist/classicy.es.js` |
| A Node server or test runner in CommonJS | `require()` (Node 20.19, 22.12 or later) | `dist/classicy.umd.cjs`, which runs `dist/classicy.umd.js` |
| A page's `<script>` tag (unpkg, jsDelivr) | the file | `dist/classicy.umd.js`, globals `classicy`, `classicyAppearancePlatinum`, … |

Each Appearance Package is the same with its own names
(`dist/appearance-platinum.es.js`, `.umd.cjs`, `.umd.js`). `require()` is
supported in Node only: these packages are `"type": "module"`, so Node reads
`dist/classicy.umd.js` as an ES module and cannot `require()` it itself, and
the exports map's `require` names, under `node`, a few-line CommonJS loader
beside it that runs it as CommonJS. It needs Node 20.19, 22.12 or later
(and every Node from 23.0): the core's UMD bundle requires `react-player`,
which ships ES modules only, and those are the first releases whose own
`require()` loads an ES module without a flag (nodejs/node#55085, "module:
unflag --experimental-require-module", in the
[22.12.0](https://nodejs.org/en/blog/release/v22.12.0) and
[20.19.0](https://nodejs.org/en/blog/release/v20.19.0) notes). The loader asks
Node itself, `process.features.require_module`, so on an older Node, on 22.10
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
runs. `main` still names `dist/classicy.umd.js` for resolvers that read no
exports map.

**Server rendering (Next.js, Remix, Astro).** Every package's bundles load in
Node with no DOM (verify:dist invariant 19, the packages' invariant 11: each
bundle imported and each loader required in a child Node, once with the
browser's globals deleted and once with Node's own, `localStorage` and
`sessionStorage` failing on any read; story 0223-a0y ran it under Node
20.19.0, 22.23.1, 24.19.0, 25.2.0, 25.5.0 and 26.7.0, under 22.12.0, whose
only output was the `ExperimentalWarning` above, since the gate loads the
packages from outside `node_modules`, and the `import` half under 20.18.3
and 22.11.0), so a server-rendering host imports Classicy as it is, without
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

- **Keep `@classicy/*` external in a server bundle that `require()`s them.**
  A Node-target bundler (esbuild `--platform=node`, webpack's `target:
  "node"`) that bundles a `require()` copies the CommonJS loader without the
  UMD bundle it reads; the loader then throws `@classicy/classicy: its UMD
  bundle, … is missing beside its CommonJS loader`. Mark the packages
  external, or `import` them. (Next.js's Pages Router keeps `node_modules`
  external on the server by default; its App Router bundles them, and
  `import`s Classicy, so the loader never takes part there.)
- **One format per process.** A process that both `import`s and
  `require()`s Classicy loads two separate libraries, each with its own
  store and registries (Node's dual-package hazard): an Appearance Package
  `import`ed registers into the ES library only. Load the core and its
  packages the same way (`verify:host-types` checks it: `host-both.mjs`).
- **Stack traces and source maps.** The loader runs the UMD bundle with a
  strict direct `eval` carrying `//# sourceURL=` the bundle's file URL (a
  plain path holding a space, `Application Support` or `First Last`, is
  dropped by V8), so a stack trace names `file:///…/classicy.umd.js` and its
  own lines and columns, and `--enable-source-maps` maps them through
  `classicy.umd.js.map` (Node maps generated code with a source URL). Strict,
  so the bundle runs as fast through `require()` as through `import`. Under
  `--disallow-code-generation-from-strings` it compiles the bundle with
  `vm.runInThisContext` instead: the same file, lines and columns, no source
  maps.
- **TypeScript in CommonJS.** The exports map's `require` has its own
  `types`: each declaration ships again as a `.d.cts` twin
  (`dist/types/src/index.d.cts`), so a `.cts` host, or a CommonJS one on
  `module: node16` or `nodenext`, type-checks `require("@classicy/classicy")`
  with or without `skipLibCheck` (`verify:host-types` checks `node16-cjs`,
  `node16-cjs-lib-check` and `nodenext-cjs`).
- **Jest.** Jest's CommonJS runtime reaches the loader, and the bundle runs
  in the test's own realm (its globals and fake timers). Jest 30 resolves a
  `require()` under `node` in every environment, `jsdom` included. Jest 29's
  `jsdom` environment resolves under `browser` instead, for which the exports
  map's `require` is `null` (`Cannot find module '@classicy/classicy'`), so
  give that environment Node's conditions,
  `testEnvironmentOptions: { customExportConditions: ["node", "node-addons"] }`
  (every package with a `node` entry, not only Classicy, then resolves to it
  in those tests), or, narrower, map only the Classicy packages to the files
  Node's own resolution gives them, their CommonJS loaders, and every other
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
`startupWordmark`, `bootScreen`, `controlStrip`, `themeLinks`,
`windowDragFeedback`, `className`, `style`; §4)
go to the desktop, whose root `#classicyDesktop` takes `className` and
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

State persists automatically to `localStorage` under the key
`classicyDesktopState` (debounced 500 ms). Because persisted state wins over
`defaultState`, clearing that key resets the desktop. A host can mirror it
to its own backend with `registerClassicyStateAdapter` (§7, "Mirroring the
desktop state").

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
`data` is your app's private state bag, written by your event handler. An
extension's record also carries `extension: true` and, when its `ClassicyApp`
passes `bootIcon={false}`, `noBootParade: true` (the startup screen leaves it
out of the parade; `ClassicyAppLoad` sets or clears it on every mount, so it
is never stale).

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
4. `ClassicyDesktopRecentItems*` → Recent Items (Apple Menu Options; §11, "Recent Items")
5. `ClassicyDesktop*` → desktop (menus, themes, backgrounds, balloon help toggle)
6. `ClassicyBootParadeIcon*` → boot parade
7. `ClassicyManagerDateTime*` → date/time manager
8. `ClassicyShortcut*` → keyboard shortcut registry
9. **Registered plugin handlers** — first registered prefix that matches wins
   (insertion order, NOT longest-match; register more specific prefixes first)
10. `ClassicyApp*` → generic app lifecycle (open, close, focus, activate)
11. Otherwise: dev-mode "Unhandled action type" warning.

Add `debug: true` to any action to get a `console.group` dump of before/after
state (non-production only).

Common built-in actions:

| Action | Payload | Effect |
|---|---|---|
| `ClassicyAppOpen` | `{ app: { id, name, icon } }` | Open an app (`openApp`, plainly): launch it, or bring a running one forward, its windows as they were when one is open (a closed one left closed, as Mac OS 8.1's Process Manager activates a running application), reopening them when none is |
| `ClassicyAppLoad` | `{ app: { id, name, icon }, contextMenu?, extension?, bootParade? }` | Register or refresh an app's record (`ClassicyApp` sends it on mount; `name`, `icon`, `contextMenu` and the extension flags are code-derived, refreshed on every load). `bootParade: false` on an extension (`ClassicyApp`'s `bootIcon={false}`) sets the record's `noBootParade`, which keeps it out of the startup parade; a load without it clears the field, and a non-extension never takes it |
| `ClassicyAppClose` | `{ app: { id } }` | Close an app |
| `ClassicyAppFocus` | `{ app: { id } }` | Focus an app (and show it, when hidden) |
| `ClassicyAppHide` | `{ app: { id } }` | Hide an open app (the Application menu's Hide <app>, HIG7 p.127): `apps[id].hidden` (session state: `sanitizeStateForPersistence` drops it, so a reload shows every app; `closeApp` clears it), its `ClassicyApp` container `hidden`, its windows mounted, a portaled modal and its scrim `display: none`; any focus (`focusApp`, `focusWindow`, a window opening, the desktop focusing the Finder: `markAppFocused`) shows it; the next shown app (the most recently focused, Finder last) takes the menu bar. No-op for an extension, a closed app or the last shown app |
| `ClassicyAppHideOthers` | `{ app: { id } }` | Hide every other open app (Hide Others); `id` takes the menu bar |
| `ClassicyAppShowAll` | `{}` | Show every hidden app (Show All) |
| `ClassicyWindowOpen` | `{ app: { id }, window: { id, size, minimumSize, position?, autoPosition?, menuBar?, windowType?, collapsable?, modal? } }` | Register (or reopen) a window. A new window opens at `position` as given, `[0, 0]` included. With no `position`, or with `autoPosition: true`, it is cascaded instead: `[30 + 10·n, 30 + 10·n]`, n being the app's window count. An existing window keeps its stored position. `ClassicyWindow` always passes a position (its `initialPosition`, default `[110, 110]`), so it never cascades |
| `ClassicyWindowFocus` | `{ app: { id }, window: { id } }` | Focus a window. A window of an app that is not open (`apps[id].open` false: not running, its windows not drawn) is never focused and its app never takes the focus: the request changes nothing (`focusWindow`, `markAppFocused`), as a Mac OS application that is not running has no windows and a background one should not "take control from the user by placing an alert box on the screen" (HIGOS7 1995, Appendix C, p. 352). Launched later, the window mounts and takes the focus as any new window does |
| `ClassicyAppFinderOpenFolder` | `{ path, focus? }` | Open a Finder window on a folder or disk; a window already open comes to the front, expanded if collapsed, with no zoom (Mac OS 8.1's Finder, double-clicking the icon of a folder whose window is open); with `focus: true` the Finder also comes to the front for a window not open yet (what `openClassicyFileSystemPath` sends, so a folder opened from another app is seen) |
| `ClassicyAppFinderOpenFile` | `{ file, path }` | Open an item the Finder's way: a folder or a disk in its Finder window, in front; a document in the application registered for its type (`routeClassicyAppOpenFile`); a document no application opens (the Finder is every type's handler until an application registers one) goes to Mac OS Easy Open, as 8.1 with its defaults: the application remembered for the document's kind (`<type>|<creator>`, `classicyEasyOpenKind`; `Finder.app` `data.openWithChoices`, persisted) opens it while it is offered, unless "Always show dialog box" (`data.openWithAlwaysAsk`); else the one application offered (mounted, `classicyFinderOpenWithOffered`) opens it at once while "Auto pick if only 1 choice" (`data.openWithAutoPick`, default on); an untrusted open that may not reach that application asks instead. Otherwise it brings the Finder forward with Easy Open's dialog (`data.openWith { path, kind, selected? }`, session only; `selected`, the remembered application, comes up selected, Open enabled): the caution icon, "Could not find the application program that created the document named “…” ." (8.1 sets a space before the period), "To open the document, select an alternate program, with or without translation:", the applications that open documents (mounted, by display name: an own declared `<prefix>OpenFile`, or registered file types, `handlesFileTypes`; never the Finder; `classicyFinderCanOpenWith`), "Show only recommended choices" checked and dimmed, and Cancel / Open (Open the default, dimmed until a choice, its ring in grays; Return, a double-click or typing a name work as in the list, Down Arrow with nothing selected selects the first application and Up Arrow nothing, Tab and Shift-Tab select the first application and keep the keyboard in the list; Escape cancels; Open brings the application chosen forward with the document's window; answered once). All its text is in the system font (`--ui-font-size`). Its window, `finderOpenWithWindow`, is a fixed modal opened at `"center"`, so it takes the shared alert and dialog placement; each package draws it: Platinum as 8.1 does (`resources/screenshots/easy-open/`), 437 px wide with its frame (`dialog.openWithWidth`), white, in black with a light bevel at the top and left, a two-pixel dark one at the right and bottom and a one-pixel shadow (`_EasyOpen.scss`). With no application to offer, Easy Open's own stop alert (8.1 with Easy Open on, `resources/screenshots/easy-open/81-easy-open-no-application-alert.png`): in the same white box (`finderOpenWithAlertWindow`, Platinum 380 px with its frame, `dialog.openWithAlertWidth`), the stop icon, "The document “…” could not be opened, because the application program that created it could not be found." and, in the same system font, "Could not find a translation extension with appropriate translators.", OK (the default; Return). With "Automatic document translation" off (`data.openWithTranslation: false`), the Finder's own stop alert instead, its first sentence alone (`data.openWith.finderAlert`). Use `openClassicyFileSystemPath` |
| `ClassicyAppFinderOpenWith` | `{ path, app: { id } }` | The Easy Open dialog's Open: opens the document in that application through `routeClassicyAppOpenFile`, under this action's trust (the dialog dispatches it trusted: the user's choice), remembers the choice for the document's kind (`data.openWithChoices`) and closes the dialog; an application that opens no documents, or the Finder, is refused with a logged warning |
| `ClassicyAppFinderSetEasyOpenOption` | `{ option: "translation" \| "alwaysAsk" \| "autoPick", value: boolean }` | The Mac OS Easy Open control panel's Automatic document translation (`data.openWithTranslation`, default on), Always show dialog box (`data.openWithAlwaysAsk`, off) and Auto pick if only 1 choice (`data.openWithAutoPick`, on); persisted. Any other option or a value that is not a boolean is ignored |
| `ClassicyAppFinderDeleteEasyOpenPreferences` | `{}` | Its Delete Preferences…: forgets every remembered choice (`data.openWithChoices`), so each kind asks again |
| `ClassicyAppFinderSetFolderColumns` | `{ path, order?, widths? }` | A folder window's list columns as the user left them, Mac OS 8.5's per-window layout (`Finder.app` `data.folderColumns[path]`, persisted, validated by `FinderFolderColumnsSchema`; follows the folder through `PathsMoved`); the window sends it when a column resize or move ends and hands it back to its `ClassicyFileBrowser` as `listColumnLayout`. Under a package with 8.5's list knobs (Platinum: `fileBrowserList.nameColumnWidth` and its siblings, §8) the list is 8.5's: Name 215, Date Modified and Date Created 178 (no narrower than 83), Size 66, the last column taking the rest, the headers but Name movable, and each date in the longest of 8.5's forms that fits its column (`formatFinderClockDateForm`, `pickFinderDateForm`) |
| `ClassicyAppFinderResetFolderColumns` | `{ path }` | View ▸ Reset Column Positions (always in the folder window's View menu, dimmed in icon view, after 8.5's movable caution alert, "Are you sure you want to reset the column order and width settings of the window “…” to the original layout?", Cancel and Reset, Reset the default): forgets the window's layout, so it shows the default order and widths |
| `ClassicyAppFinderOpenWithCancel` | `{}` | The Easy Open dialog's Cancel: closes it, opening nothing; the Finder stays in front |
| `ClassicyAppFinderRevealItem` | `{ path }` | Find File's Open Enclosing Folder: the Finder comes to the front with the item selected, in its folder's window (opened or focused; `Finder.app` `data.reveal { path, seq }`, session only, which that window's `ClassicyFileBrowser` applies as its `reveal`), or, for an item mirrored on the desktop (`classicy-desktop-item:<path>`), its desktop icon selected and no window. Use `revealClassicyFileSystemPath`, which refuses invisible places first (§11, "Find File") |
| `ClassicyAppFinderRevealDone` | `{ seq }` | Sent by the folder's Finder window once its browser has selected the revealed item: forgets `data.reveal` when its `seq` matches, so the reveal is never applied again (closing that folder's window, `ClassicyAppFinderCloseFolder`, forgets it too) |
| `ClassicyAppFindFileShowFind` | `{ findWindow?: boolean }` | Launch Find File, or bring it to the front with its windows in their own order, the Find window reopened only when none is open (the Finder's File ▸ Find…, ⌥F); `findWindow: true` brings the Find window itself forward, reopened if closed (Find File's own File ▸ Find…) |
| `ClassicyDesktopChangeTheme` | `{ activeTheme: "<themeId>" }` | Switch theme (the active package's loaded built-ins, then its defaults and presets, then custom themes, then other packages' built-ins) |
| `ClassicyDesktopChangeAppearancePackage` | `{ packageId: string }` | Switch the active Appearance Package (`System.Manager.Appearance.packageId`, persisted, default `"platinum"`); activates a copy of the package's default theme unless the active theme already belongs to it (`theme.package`). An unregistered id is a logged no-op; untrusted dispatches never reach it (`ClassicyDesktop*` floor) |
| `ClassicyDesktopChangeColor` | `{ colorKey, index?, color }` or `{ family, key, color }` | Set one theme color, or one of the active package's own colors (forks a built-in into "Custom"; see §8, "Package color families") |
| `ClassicyDesktopChangeMetric` | `{ metricKey, value }` or `{ family, key, value }` | Set one core layout metric, or one knob of the active package (forks a built-in into "Custom"; see §8) |
| `ClassicyDesktopChangeAppearanceOption` | `{ path, value }` | Set one other theme value by allowlisted dotted path, e.g. `"sound.pack"` (forks a built-in into "Custom"; see §8) |
| `ClassicyDesktopLoadThemes` | `{ availableThemes: ClassicyTheme[] }` | Replace the theme list. Each entry is validated against `ClassicyThemeSchema` like an import (`readClassicyLoadedThemes`; see §8 "Theme files"): missing metric groups are filled, a missing `package` becomes `"platinum"`, undeclared keys are stripped and a registered wallpaper is held by its filename. An invalid entry (a font size outside 8–72, a bad color, an unsafe `backgroundImage`, a non-object) is dropped with a `ClassicyDesktopManager` warning naming its id or index and its first issue; if no entry is valid, the list is left unchanged (one more warning). A theme for an unregistered package is kept |
| `ClassicyDesktopImportTheme` | `{ theme: ClassicyTheme }` | Add a (schema-validated) theme to `customThemes` with a fresh id and activate it. A theme whose `package` is not registered (Platinum included: no package counts as installed until it registers) is refused with a `ClassicyAppearance` warning and `Desktop.errorDialog` `{ title: "Appearance", message }` (see §8 "Theme files") |
| `ClassicyDesktopChangeBackground` | `{ backgroundImage }` | Set wallpaper; a registered wallpaper (its filename, `<package>\|<file>` or its source) is stored by filename when it is the theme's package's, or Platinum's and the theme's package has no file of that name, else as `<package>\|<file>` (`portableClassicyWallpaper(value, theme.package)`; never decided by the active package). A relative or unknown value renders no image; the Desktop tab's Picture field accepts only absolute http(s) URLs (`isClassicyBackgroundPictureUrl`) |
| `ClassicyDesktopSetBalloonHelp` | `{ disableBalloonHelp: boolean }` | Toggle balloon help globally |
| `ClassicyDesktopSetAppMenuName` | `{ showName: boolean }` | Show the front application's name in the Application menu's title, or its icon alone, for every application (`System.Manager.Desktop.appMenuShowsName`, persisted; absent, shown). The title's grip sets it (§4.12, "The Application menu's title"); a package that draws the title as its icon alone (System 7) draws it so either way |
| `ClassicyDesktopSetDoubleClickTitleToCollapse` | `{ doubleClickTitleToCollapse: boolean }` | Toggle whether double-clicking a window's title bar collapses it (`System.Manager.Desktop.doubleClickTitleToCollapse`, default `true`; the Appearance control panel's checkbox) |
| `ClassicyDesktopChangeAlertSound` | `{ alertSound: string }` | Set the default alert sound (a `ClassicyAlert*` key) |
| `ClassicyDesktopChangeAlertVolume` | `{ alertVolume: number }` | Set the alert level, 0–100 (clamped, rounded; non-finite ignored) |

Helper functions (exported, callable inside custom handlers): `openApp`
(`(ds, id, name, icon, { document?, windows?, forOwnWindow? }?)`: a plain
open of an app running with a window open only brings it forward
(`focusApp`), otherwise it reopens every window the app closed that is
mounted, and of a running app left with no window open counts a reopen for
`ClassicyApp`'s `onReopen`; a document open reopens and fronts only the
document's windows (`${id}_file_${document}`, `classicyDocumentWindowId`,
and `windows`), one already open behind another of the app's windows
included, holds a launch to the same rule, and remembers `document` under
Recent Documents, §11 "Recent Items"; `forOwnWindow`, a plain open made for
a document whose window the kernel cannot name, counts no reopen),
`closeApp` (quit: closes the windows and the documents, `data.openFiles`
and what the app's quit handler closes), `focusApp` / `activateApp`, `deFocusApps`, `focusWindow`,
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
| `desktopIconBalloonHelp` | `string \| ClassicyIconBalloonHelp` | — | stored on the icon record as given; an untitled balloon is titled at render with the name the icon shows. Omitted, the icon shows the package's `apps[id].description`, else the manifest `description`, resolved at render |
| `addSystemMenu` | `boolean` | — | contribute to the system menu |
| `extension` | `boolean` | — | background app: no windows UI affordances, no icons |
| `globalShortcuts` | `{ shortcut, event, eventData?, title? }[]` | — | honored only for extensions |
| `windowlessMenu` | `ClassicyMenuItem[]` (memoize) | — | the menus shown while the app is the front application with **no open document window** (not `ClassicyWindow`'s `appMenu`: a document window, About included, keeps it out; a dialog, an alert or a palette does not, so these are the bar's under them, dimmed under a modal); under `menuBar.placement: "window"` only its chords act |
| `onReopen` | `() => void` | — | called when the app, already running with **no open window record**, is opened again by a plain `ClassicyAppOpen` (its icon, the Apple menu, Recent Applications), its launch over: Finder 8's reopen application Apple event (Apple Technote TN1102, "Mac OS 8", https://developer.apple.com/library/archive/technotes/tn/tn1102.html, "If no windows are open in the application, the action taken should be similar to what happens when the open application ('oapp') Apple event is received after the application is launched"). Show a window as on launch (SimpleText opens an untitled one, as Mac OS 8.1's did); never called for a document open (the generic queue's `forOwnWindow` open included), during the app's launch, or while any window, a palette or dialog included, is open. `openApp` counts the request in `apps[id].reopened` (session state, cleared by a quit, so a run counts from 1 again); `ClassicyApp` answers a count that changes while it is mounted, recording every value it sees, the cleared one included |
| `bootIcon` | `boolean \| string` | — | show in the boot icon parade (string = custom icon); an `extension` parades already, and `false` keeps it out (Mac OS 8.5's Application Switcher shows no icon there) |
| `debug` | `boolean` | `false` | |
| `handlesFileTypes` | `ClassicyFileSystemEntryFileType[]` | — | register as a file-type handler |
| `handlesOwnFiles` | `boolean` | `false` | draw your own windows for the queued `data.openFiles` (else `ClassicyApp` draws one plain window per path). Give a document's window the id `` `${id}_file_${path}` `` (`classicyDocumentWindowId`) and dispatch `` `ClassicyApp${name}CloseFile` `` with the path when it closes (§11, "Recent Items": the window-id convention) |
| `contextMenu` | `ClassicyMenuItem[]` | — | app-level right-click menu |
| `noDesktopIcon`, `inApplicationsFolder` | `boolean` | — | **deprecated** aliases; note `noDesktopIcon` alone no longer hides the app from Applications |

Menu/lifecycle hooks for app authors: `useClassicyWindowClose`,
`useClassicyAboutMenu`, `useClassicyHelpMenu`, `useClassicyEditMenu`, plus
menu-item helpers `quitAppHelper`, `quitMenuItemHelper`,
`closeWindowMenuItemHelper`, `closeAllWindowsMenuItemHelper`.

**Quitting with unsaved work** (`ClassicyAppQuit.ts`): `ClassicyAppClose`
(and `quitAppHelper`'s action) quits at once and discards whatever the app
has not saved. To quit the way an app's own File > Quit does, asking first,
call `requestClassicyAppQuit(appId)`: it runs the app's quit guard and
dispatches `ClassicyAppClose` only when the guard resolves `true`. It resolves
whether the app quit and never rejects: a guard that throws or rejects is a
refusal (the app keeps running) and is logged through `classicyLog`
(`ClassicyAppQuit`, `error`). A second request for the same app while one is
asking joins it, but only while the guard it waits on is still the app's;
requests for other apps never wait on it. **A guard must always settle**
(resolve once the user answers, or at once with nothing to ask): one that
never does holds every later request for its app until it is replaced or
unregistered, which releases the app, so the next request asks afresh. An
app with unsaved work registers its guard from an effect,
`registerClassicyAppQuitGuard(appId, () => boolean | Promise<boolean>)`
(returns the unregister), and points its Quit item at
`requestClassicyAppQuit` (`{ ...quitMenuItemHelper(…), onClickFunc }`).
SimpleText's guard asks to save each unsaved document, HyperCard's each
unsaved stack.
`ClassicyAppIdContext` provides the current app id to descendants.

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
- `controlPanel: true` marks the app a control panel, not an application:
  Recent Applications never lists it (§11, "Recent Items"). Any registration
  of the id that says so makes it one; the bundled control panels (Appearance,
  Sound, Date & Time, Screen Saver, Control Strip, Apple Menu Options) do.
  Drive Setup is an application on the Mac, and stays one.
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
- `ClassicyMenuItem = { id, title?, image?, imageAlt?, icon?, disabled?, checked?, mark?, description?, keyboardShortcut?, event?, eventData?, onClickFunc?, menuChildren?, part?, balloon?, ... }` (`imageAlt` is the `image`'s alt text, defaulting to `title`, for an item drawn as its image alone, as the menu bar's Apple menu is (`"Apple"`) and its Help menu is when the active package registers the `helpMenuTitle` system art; an item with no `title` carries `imageAlt` as the `title` of its analytics events; `part` renders as the item's `data-classicy-part`, never a DOM `part` attribute; an item with `checked` set, `true`, `false` or `"mixed"`, renders as `role="menuitemcheckbox"` with that `aria-checked`, every other item as `role="menuitem"`, so query checkable items by `menuitemcheckbox`; `mark: "diamond"` draws the Notification Manager's ◆ in the mark column of an item that is not checked, §4.11; `description` is the item's `aria-description`; `titleClassName` draws the title's text in a `<span>` of that class, which a stylesheet can size or cut apart from the item's image: the Application menu's name, `classicyDesktopMenuAppSwitcherName`; `titleWidthSamples` reserves the widest of several labels, and the Application menu no longer passes it)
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
.classicyWindow.active { … }            /* .inactive, .collapsed, .dragging */
.classicyBevelButton.checked.pressed { … }
```

| Component (root class) | States it sets |
|---|---|
| `ClassicyWindow` (`classicyWindow`; its contents get `collapsed` too) | `active`, `inactive`, `collapsed`, `dragging` |
| `ClassicyButton` | `default` (`isDefault`), `pressed` (`depressed`) |
| `ClassicyBevelButton` | `checked`, `pressed`, `mixed`, `disabled`, `open` (its menu or panel is showing) |
| `ClassicyCheckbox`, `ClassicyRadioInput` | `checked`, `mixed`, `disabled`, `default` |
| `ClassicyPlacard` | `pressed` (also while its menu is open), `disabled` |
| `ClassicyImageWell` | `selected`, `disabled` |
| `ClassicyIcon` | `selected`, `dragging` |
| `ClassicyDesktopIcon` | `selected`, `open` (its app is open, or its folder is open in a Finder window), `dragging` |
| `ClassicyControlStrip` | `collapsed`, `dragging` |
| `ClassicyMenu` items | `disabled`, `open` |
| `ClassicyTabs` tab buttons and their wrappers (`classicyTabButtonWrapper`); `ClassicyListBox` options, `ClassicyTree` nodes, `ClassicyTable` rows and sorted column header, Finder list rows, color picker crayons and modes | `selected` (plus `disabled` where an item can be disabled) |
| `ClassicyPopUpMenu` | `open`, `disabled`; while it is open, its label's root (`classicyControlLabelHolder`) and its indicator (`classicyPopUpMenuIndicator`) carry `open` too |
| `ClassicyDisclosure` (its content element) | `open` |
| `ClassicyFileInput` | `error` |
| `ClassicyInput` (the `<input>`) | `selected` (while it has focus and a selection that runs to its text's end, the whole text or its tail; the `<input>` then carries `--classicy-input-selection-start`, the selection's start in px from its text's left edge, its own scrolling included, and `data-classicy-selection` (`all` from the text's first character, `tail` from a later one), and System 7 highlights the line from there to the field's right edge, as TextEdit did: the whole line a pixel left of the text's pen position, a tail from its first character's) |
| `ClassicySlider`, `ClassicyPopUpSlider`, `ClassicyComboBox`, `ClassicyLink`, `ClassicyOutput`, `ClassicyControlLabel`, `ClassicyColorPicker` swatch, `ClassicyLittleArrows` (`classicyLittleArrows`, while both its arrows are) | `disabled` |
| `ClassicyScrollArea` (`classicyScrollArea`; each bar `classicyScrollBar` and the corner too) | `inactive` (the root, bars and corner, while its window is inactive); on a bar, `fits` (its axis has nothing to scroll: no thumb); `pressed` on a held arrow or track, `dragging` on a dragged thumb |

Not every declared state has a component row above:

- `active` and `inactive` are set by `ClassicyWindow`, from the window
  manager's focus rather than a prop: the focused window (and every modal) is
  `active`, every other open window `inactive`. `ClassicyScrollArea` sets
  `inactive` on its root and bars from the window it is drawn in (through
  `ClassicyWindowActiveContext`), unless its `inactive` prop says otherwise.
- `hover`, `focused` and `expanded` are declared for appearance packages and
  hosts, but no Classicy component sets them and no Classicy rule reads them
  yet. Classicy styles hover and focus with the `:hover` and `:focus-visible`
  pseudo-classes, and an expanded disclosure or menu is `open`. A package or
  host may add them itself (through `className`), knowing Classicy never
  toggles them.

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
| `data-classicy-control` | `close`, `zoom`, `collapse` | the window title bar's control boxes |
| `data-classicy-role` | `default`, `cancel`, `other` | every `ClassicyAlert` button (the default button, the `role: "cancel"` button, any other including Help) |
| `data-classicy-selection` | `all`, `tail` | a `ClassicyInput`'s `<input>` while it is `selected`: `all` when the selection starts at the text's first character (the whole text), `tail` when it starts at a later one. A tail scrolled so its first character sits at the field's left edge publishes `--classicy-input-selection-start: 0px`, as the whole text does, so this is what tells them apart (System 7 highlights a tail from its first character's pen position, the whole line a pixel left of the text's). Absent while the field is not `selected` |
| `data-classicy-part` | `apple`, `app`, `help`, `switcher`, `switcher-grip`, `extensions`, `clock`, `window-menu-bar`; `modifier-control`, `modifier-option`, `modifier-shift`, `modifier-command`; `scrollbar`, `scroll-arrow-start`, `scroll-track`, `scroll-arrow-end`, `scroll-thumb`, `scroll-corner`, `scroll-drag-outline`; `menu-scroll-up`, `menu-scroll-down`; `selection-marquee`; `zoom-rect`; `drag-outline`, `grow-outline`, `grow-outline-content`, `grow-outline-grow-box` | the menu bar's clusters: Apple menu, each app menu title, Help, the application switcher (the Application menu's title) and its grip, the menu-bar extensions and the clock; the root of a window's own menu bar (`ClassicyWindowMenuBar`); each modifier glyph span (`classicyKbdModifier`) a `ClassicyKbd` renders; and a `ClassicyScrollArea`'s parts: each bar, its arrow toward the start (up or left) and toward the end, its track, its thumb, the corner where two bars meet, and the outline an on-release thumb drag moves (`layout.scrollBar.thumbDrag`, §8); and a scrolling pop-up or combo box menu's indicators over its first and last rows (§4.3); and the selection rectangle a drag from empty space draws on the desktop and in a file browser (`classicySelectionMarquee`; on the desktop also `classicyDesktopSelect`; §7, "Selection rectangle"); and each zoom rectangle a window opening from an icon or closing back to it draws on the desktop (`classicyZoomRect`, in the `classicyZoomRects` layer; §4.1, "Zoom rectangles"); and the outline a window move draws (`drag-outline`, `classicyDragOutline`) and the grow image a resize draws (`grow-outline`, `classicyGrowOutline`, with `grow-outline-content` and `grow-outline-grow-box` inside it), in the `classicyWindowOutlines` layer, under the outline feedback (§4.1, "Dragging, the desktop's box and the keyboard") |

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
  `AppleGuideWindow`, `FinderAboutThisComputer`, `FinderPreferences`,
  `HyperCardDialog`) forward them to their `ClassicyWindow`.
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
  `WebViewer`, `AppleGuide`, `ClassicyScreenSaver`,
  `ClassicyApplicationSwitcher`, the control panels and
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
| `icon` / `hideIcon` | `string` / `boolean` | none / `false` (a proxy icon only for a window that represents an item: a folder, disk or document, Mac OS 8.5's) |
| `closable` / `zoomable` / `collapsable` / `resizable` / `scrollable` | `boolean` | all `true` |
| `fitsScrollBars` | `boolean` | the package's `layout.scrollBar.fitsBars` for a resizable, non-utility window, else `false`: keep both bars (`fits`) while the content fits |
| `modal` | `boolean` | `false` |
| `movable` | `boolean` | `true` (modal only) |
| `defaultWindow` | `boolean` | `false` |
| `initialSize` / `minimumSize` | `[w, h]`, each `number \| "\${number}%"` | `[350, 0]` / `[300, 0]` (0 = auto) |
| `initialPosition` | `[x, y]` — x: `number \| "left" \| "center" \| "right"`, y: `number \| "top" \| "center" \| "bottom" \| "alert" \| "finderAlert" \| "standardFile" \| { bottom: number }`. Every symbolic value is resolved in the room on the desktop the window opens in (`classicyWindowRoom`, `ClassicyWindowRoom.internal.ts`: the desktop's box, `classicyDesktopBox` in `Desktop/ClassicyDesktopBox.internal.ts`, cut only where the user can never scroll it into view: the browser window's edge on an axis the page cannot scroll (the viewport's overflow `hidden` or `clip`), and the padding box of an ancestor that clips without scrolling; measured from where the desktop's corner sits; so an embedded desktop places its windows inside itself, one below the fold of a page that scrolls in its whole box however the page is scrolled, and a larger one on a page that hides its overflow in the part that shows), as is the clamp that keeps a window on screen; `resolvePosition` and `clampWindowPositionToViewport` take the room as their `viewport` argument. Three tops are Mac OS's own places, each on whole pixels and counting the menu bar as it is drawn (its painted underside, `classicyScreenMenuBarUnderside`, the measurement window drags count: 20 rows in 8.1 and 8.5 and under both packages, Platinum's bar drawn as 8.1's and 8.5's, a white row, the face, a #999999 row and its black line; not the 30 px band windows keep clear of): `"alert"`, the alert position, which places the window's structure, its frame and the shadow it paints right and below (`classicyWindowStructureShadow`: 1 px under Platinum, none under System 7): `x = floor((W - w - s) / 2)`, `y = bar + floor((H - bar - h - s) / 5)` (`CLASSICY_ALERT_POSITION_DIVISOR`; HIGOS7 p. 150, and Mac OS 8.1's Dialog Manager: Stickies' 366 × 129 alert at (136, 86), (232, 114) and (328, 143) on 640×480, 832×624 and 1024×768; a fixed modal, `type="error"` or `movable={false}`, takes it for a `"center"` y); `"standardFile"`, where 8.1 and System 7.5.3 open the Standard File box (across as an alert; the bar, then a fifth of the whole height beside the frame, rounded: 8.1's 356 × 223 box at (141, 71) on 640×480 and (237, 100) on 832×624, 7.5.3's 360 × 227 one at (140, 71)); `"finderAlert"`, where the 8.1 Finder opens its own alerts, which is not the alert position (its 374 × 104 frame centered, rounded, at y 87, 123 and 159 on 640×480, 832×624 and 1024×768: `(H - h - 28) / 4`, rounded down, `CLASSICY_FINDER_ALERT_POSITION_DIVISOR`/`_INSET`; a window with a title bar `t` rows deep, `classicyWindowTitleBarDepth`, Mac OS 8.5's movable Finder alert, places its content there and rises by `t`: `max(bar, floor((H - (h - t) - 28) / 4) - t)`, 8.5's 374 × 125 window at (133, 66), (229, 102) and (325, 138)). `{ bottom: n }` puts the window's bottom edge `n` px above the room's, its top on a whole pixel (a window sized by its content, such as Apple Guide's, is placed by the height it turns out to have). A window at a symbolic position is placed before it is first drawn: measured in a layout effect where its width does not depend on its left edge (at the room's left edge for a symbolic left: a box sized by its content is only as wide as the room right of its left edge) and drawn there, once; it is placed again as its content resizes, until the user moves it, and never while it is collapsed (it rolls up in place) | `[110, 110]` |
| `windowType` | `"document" \| "utility"` | `"document"` |
| `zoomMode` | `"full" \| "horizontal" \| "vertical"` | `"full"` |
| `headerVariant` | `"standard" \| "list"` | `"standard"` |
| `header` / `placard` | `ReactNode` | — |
| `appMenu` / `contextMenu` | `ClassicyMenuItem[]` | — |
| `alwaysOnTop` / `contentFrame` / `dimContents` | `boolean` | `false` / `false` / `true` (`dimContents` only picks the inactive contents' class, `classicyWindowContentsDimmed` or `…NotDimmed`; neither shipped package fades either, as Mac OS 8.1, 8.5 and System 7.5 draw an inactive window's contents as they are) |
| `utilityTitle` | `boolean` | `false`: a utility window draws `title` in its drag region, between two bands of the windoid's texture, with no proxy icon (the bar gets `classicyWindowTitleBarUtilityTitle` and the window's root `classicyWindowUtilityTitled`, so a package may give that bar a height of its own and the collapsed window with it; Platinum draws its dots on both bands and the bar a row taller above and below its boxes), as the Application Switcher's palette does (§4.12) |
| `onZoomBox` | `(keys: { option, shift }) => boolean` | — : replaces what the zoom box does (it no longer zooms); called with the Option and Shift keys held at the press, and returns whether the window now draws larger, the `zoomed` of the `zoom` event the package hears (its zoom sound). The palette sets its options this way |
| `analyticsPath` / `analyticsExclude` | `string` / `boolean` | derived / `false` (see §9) |
| `onCloseFunc` | `(id: string) => void` | — |
| `onBeforeClose` | `(id: string) => boolean \| Promise<boolean>` | — (close always proceeds) |
| `idealSize` | `[w, h]`, each `number \| "\${number}%"` | — (zoom fits the content) |
| `hidden` | `boolean` | `false` |
| `growable` | `boolean` | `false` |
| `type` | `"default" \| "error"` | `"default"` |
| `playAlertSound` | `boolean` (an error modal's alert sound on open) | `true` |
| `backgroundColor` | `string` | — |
| `initialFocusRef` | `RefObject<HTMLElement \| null>` | — (nothing focused) |
| `zoomIconPath` | `string` (a folder's or drive's path) | — (closes with no zoom) |
| `clickThrough` | `string` (a CSS selector) | — : the elements of the contents whose first click, while the window is not the active one, also acts (below, "The first click"); Finder passes its icon views' icons |

`initialFocusRef` names the element that takes keyboard focus when the
window *becomes* the focused window (the store's `focused` flag turning true
while open, collapsed or not — not on every render, so of several restored
windows only the focused one takes it) and has no focus of its own to take
back: its first activation, or after it was closed and opened again (below,
"Dragging, the desktop's box and the keyboard"). It is skipped when focus is
already inside the window (an input the user clicked keeps it), re-applied
on a title-bar press in the already-focused window, and focused with
`preventScroll`. For a `modal` window it is the focus trap's initial target
instead. Finder passes its list view's list box, or its icon view's icons'
holder (via `ClassicyFileBrowser`'s `focusTargetRef` / `ClassicyTable`'s
`containerRef`), so the arrow keys, Return and Select All work as soon as a
folder opens or its window comes to the front.

#### Dragging, the desktop's box and the keyboard

Three rules of the core's, measured on Mac OS 8.1 and System 7.5.3 (Infinite
Mac; Note Pad's window on the 640 × 480 screen, the menu bar 20 high). They
are behavior, not look: every package has them.

**A drag follows the Window Manager's `DragWindow`**
(`Window/ClassicyWindowDrag.internal.ts`). Its bounds rectangle is "four
pixels in from the menu bar and from the other edges of the screen" (Inside
Macintosh: Macintosh Toolbox Essentials, Window Manager), and the rule is
the pointer's, never the window's:

| The pointer | The window |
| --- | --- |
| inside the bounds: the desktop four pixels in from each edge and from the menu bar's underside as drawn (`classicyWindowDragBounds`, `CLASSICY_WINDOW_DRAG_INSET`, `classicyScreenMenuBarUnderside`) | goes where it is taken, past any edge and under the menu bar. 8.1: pressed 10 down its title bar and let go at y 470, Note Pad's top was at 460, its title bar the only part on the screen; let go at y 24, its top was at 14, six rows under the menu bar; dragged up by its bottom frame edge, all of it but that edge was above the screen |
| outside them: within four pixels of an edge, in the menu bar, or off the desktop (a Mac's pointer cannot leave its screen; a page's leaves the desktop for the rest of the page and the browser's frame) | is back where the drag found it (8.1's outline is gone), and a release there moves nothing. 8.1 moved the window for a release at x 4 and 635 and y 24 and 475, and left it for one at x 3 and 636 and y 23 and 476 |

- **What a drag draws** is the package's `layout.window.dragFeedback`
  (`useClassicyWindowDragFeedback`; a host's `ClassicyDesktop`
  `windowDragFeedback` wins, and a package that declares nothing gets
  `"live"`). Under `"outline"` (Platinum and System 7) the window stays
  drawn where it is for the whole gesture, contents and all, and its store
  position changes only at the release; the outline of its structure region
  (its border box and outer shadow, `measureClassicyWindowOutline`) follows
  the pointer from the first move past the threshold, drawn while the
  pointer is inside the bounds and gone outside them, as 8.1 and 8.5 draw it
  (8.1: Note Pad held at (70, 470) still drawn at (29, 29), its outline at
  the pointer, `platinum-81-window-drag-outline-bottom.png`; 8.5's pen,
  `platinum-85-window-drag-outline.png`). It is `data-classicy-part="drag-outline"`
  (`classicyDragOutline`), in a `classicyWindowOutlines` layer the core
  appends to the window's desktop (`startClassicyWindowOutline`,
  `Window/ClassicyWindowOutline.ts`; no stacking context, z-index 400: over
  every window, the floating layer and the Control Strip, under the menu
  bar, as the Window Manager drew in the desktop less the bar), carrying the
  desktop's corner as `--classicy-pattern-origin-x`/`-y`; the package draws
  it (Platinum: Mac OS 8.5's band two pixels wide of the 50% checker in XOR,
  `dragOutline.width`; System 7: one pixel). Under `"live"` the window itself
  follows (the package's `.dragging` rule), so "the outline is gone" is the
  window back at its place. A move or a resize captures the press's pointer
  (`setPointerCapture` on the element pressed, its pointerdown's id), since
  under the outline the window stays put and the pointer crosses whatever
  lies below it: a frame there (a web view's iframe, in the window or
  another) would take its moves and its release. A resize under `"outline"` keeps the window's
  size until the release while GrowWindow's grow image follows the pointer:
  `grow-outline` (the new frame with its shadow), and side by side inside it
  `grow-outline-content` (the content region) and `grow-outline-grow-box`
  (the grow box at the content's corner), the root carrying their places as
  `--classicy-grow-outline-content-left|top|width|height` and
  `--classicy-grow-outline-box-width|height`; Platinum draws 8.5's frame and
  content region notched around the grow box (`platinum-85-window-grow-image.png`),
  System 7 the frame, the line under the title bar and the scroll bars'
  lines (HIG7 Figure 5-26), one pixel each (`growOutline.width`). Under
  `"live"` the window is resized as the pointer goes (`.classicyWindowResizing`).
- A real mouse move with no button down while a press is followed is the
  release the page never heard (let go over the browser's frame or another
  window; Firefox reports a pointer past the viewport that way), and is
  taken as the release, at its point (`isClassicyPressReleaseMissed`;
  trusted events only, since a scripted event's `buttons` says nothing). A
  resize ends the same way. A lost pointer stream (the window blurs, a
  `pointercancel`, the page hidden) ends the move where it last put the
  window.
- The top bound is four pixels under the screen menu bar the desktop draws:
  `classicyScreenMenuBarUnderside(el, fallback)`
  (`Desktop/ClassicyDesktopBox.internal.ts`) reads the bar's painted
  underside, its outer `box-shadow` included, from the desktop's top. That
  is not always `--menu-bar-height`, the band a window opens and zooms clear
  of: under Platinum the band is 30 px (2.5 × the control size) while the
  bar is drawn 21 rows high, so the bounds start at 25, four rows under it,
  as 8.1's start at 24 under its 20-row bar. The band stands in where no bar
  is drawn (none mounted or laid out; the `window` placement, whose band is
  0). System 7's band is its bar (20).
- **The first click.** A primary press in the contents of a document window
  that is not the active one (not focused, or its application not in front)
  only brings it forward, at the press (`useClassicyWindowFirstClick`,
  `Window/ClassicyWindowFirstClick.internal.ts`): the contents hear none of
  its pointer and mouse events, its default is prevented (no caret placed,
  no focus moved, no selection or drag started), so the window's keyboard
  focus comes back where it was, and the page around hears it as a press on
  the window's root (the mouse events are dispatched again there, so a menu
  open elsewhere closes on it and the application's container takes its
  click). The take ends with the press: a task after its release, wherever
  it is let go (a press let go outside the window has no click, and the
  next release over the window, a drop, is heard), or at its pointer's
  `pointercancel`; a click with no press behind it (`detail` 0: Space or
  Enter on a button, a script's `click()`) always acts. HIG7 p.139: "the
  click activates the window, but makes no other changes"; Mac OS 8.1 and 8.5 both kept Note Pad's insertion point at the
  end after a click in its text, and the key typed next went there
  (`platinum-85-first-click-*.png`). Left alone: the window's title bar
  (which drags on that first press, the window coming forward at the press,
  8.5's g0), its frame edges and its own menu bar; the elements its
  `clickThrough` selector names (Finder's icon views pass their icons: the
  first click on an icon selects it, 8.1 and 8.5,
  `platinum-85-first-click-icon.png`); a right, middle or Control press (the
  contextual-menu click); floating, utility and modal windows. The grow box
  is the active window's only (Inside Macintosh's FindWindow: `inGrow`, "in
  size box (active window only)"), so a first press on it only activates.
- A press and release with no travel (a click in the window, a press on
  its title bar that goes nowhere) is no move: the window's record keeps
  its own place. A window the desktop holds back while it is smaller is
  drawn somewhere else than it is stored, so a click in it stores nothing
  new, and it returns to its place when the desktop grows. A resize stores
  the place the window is drawn at.
- The grow box goes no further than the desktop: the pointer a resize
  follows is held to the desktop's box, its last pixel included
  (`classicyPointWithinDesktop(point, box)`, the box read once at the
  press), as a Mac's pointer, and so GrowWindow's grow box, stops at the
  screen's edge; past the corner the window keeps (the anchor) the size on
  that axis is its smallest, never the distance the other way. The
  smallest is the least size the window can be used at
  (`classicyWindowSmallestSize(el, chrome)`,
  `Window/ClassicyWindowSmallestSize.internal.ts`, measured off the drawn
  window at the press: its title bar, and its own menu bar, whole above
  its grow box, and the title bar's boxes clear of one another), on every
  corner and both axes, as 8.1's GrowWindow keeps the outline at its
  sizeRect minimum and HIG7 p.155 asks (never leave a window where it
  cannot be used): SimpleText's window taken past its top-left corner is
  311.6 × 49.6 under Platinum and 302 × 35 under System 7, its title bar
  whole and its grow box under it. A resizable window is drawn at least
  that size too (its `min-width`/`min-height`, beside its own
  `minimumSize`), so a size stored smaller draws usable.
- Where a stored position is drawn: `holdClassicyWindowPosition(position,
  frameSize, menuBarHeight, desktopSize, menuBarUnderside?)` keeps it as stored
  wherever a drag could have left it (some point of the window's frame
  within the bounds, `isClassicyWindowWithinDragReach`), so a window left
  hanging past an edge is there after a reload. Only one out of the
  pointer's reach (the desktop shrank, or a larger one saved it) is brought
  back by `clampWindowPositionToViewport(position, size, menuBarHeight?,
  viewport?)` (#248: wholly into view when it fits, by the frame's measured
  size, since an auto dimension is stored as 0), which also places a window
  that opens; `resolvePosition(pos, size, menuBarHeight?, centering?,
  viewport?)` and it take the desktop's size as `viewport` (default: the
  viewport's). The reach is judged by the drag's own bounds
  (`menuBarUnderside`, default `menuBarHeight`); a window brought back is
  placed below the band.

**The desktop is its contents' containing block and never scrolls**
(`ClassicyDesktop.scss`, `Desktop/ClassicyDesktopBox.internal.ts`).
`.classicyDesktop` is `position: relative; overflow: hidden`: a window left
past an edge, or below a desktop that shrank, is cut at the desktop's edge
and extends neither the desktop's scrollable area nor the page's, for a
full-page desktop and an embedded one alike. It is a held scroll container
on purpose: the browser's scroll into view of a control it cuts off (a
`focus()`, a Tab into a window left past an embedded desktop's bottom, a
`scrollIntoView`, a find) stops at the desktop instead of scrolling the
host's page, and `ClassicyDesktop` puts its root back at its origin in the
same frame (`holdClassicyDesktopOrigin`, its `onScroll`). With `overflow:
clip` the desktop was no scroll container, and those scrolls went on to a
host page taller than the viewport. Classicy's own reveals of a row (a list
view's cursor, a Finder reveal) scroll only the row's own scrollers,
innermost first, by the least that shows it, its scroll margin outside it
and inside their scroll padding, never the desktop or the page
(`scrollClassicyIntoViewWithin(el, scroller?)`,
`ScrollArea/ClassicyScrollIntoView.internal.ts`; never
`Element.scrollIntoView`, which scrolls the page too). The scroll margin is
how a row keeps clear of a sticky part of its scroller: the Finder's list
rows carry the column header's height as their `scroll-margin-top` while the
header is drawn in the list's own scroller (`layout.fileBrowser
.listColumnTitles` `"inList"`, which marks the list's container
`classicyFileBrowserViewTableHeaderInList`), so Up Arrow, Home and a reveal
stop with the row below the header, and the list view's reveal scrolls the
item's row, which carries it. With the titles above the list (System 7's
`"aboveList"`) no header is in the scroller and the rows carry no margin:
Up Arrow onto a row the list shows whole scrolls nothing. A box that clips
(`overflow: hidden` or `clip`) is passed over, not scrolled. The one
exception: a pop-up menu's and a combo box's list (`ClassicyPopUpMenu`,
`ClassicyComboBox`) keep `scrollIntoView({ block: "nearest" })` for their
active row, since each is a fixed-position portal placed inside the
desktop's bounds and the viewport, which the call does not move; their
scroll padding keeps the row clear of the scroll indicators. So:

- A window's and a desktop icon's `left`/`top` count from the desktop's
  corner, not the viewport's. Code that turns a pointer position or a
  bounding rectangle into one subtracts `classicyContainingBlockOrigin(el)`
  (the offset parent's padding-box corner); the window's move, resize and
  zoom and the desktop icon's drag do, so a desktop embedded anywhere in its
  page moves them by the pointer's travel.
- The desktop's box is `classicyDesktopBox(el?)` (`{ left, top, width,
  height }` in viewport coordinates: the nearest `.classicyDesktop`'s
  padding box, a host's border on it left out, or `#classicyDesktop`'s; the
  viewport's with no desktop or one not laid out), never
  `window.innerWidth`/`innerHeight`: the drag's bounds, the grow box's
  limit and a window's placement read it. The screen menu bar's drawn
  underside, from the desktop's top, is
  `classicyScreenMenuBarUnderside(el, fallback)` (below). Both names and
  meanings are stable: other code that needs the desktop's bounds or the
  bar it draws reads them, not the DOM.
- A reducer never reads the DOM, so the icon grid (`createGrid`,
  `classicyDesktopIconGridPosition`, run by Clean Up and
  `ClassicyDesktopIconAdd` inside the store's `set()`) reads
  `classicyPublishedDesktopSize()`: the size `ClassicyDesktop` published for
  its root (`useClassicyDesktopSizePublisher(desktopRef)`, in a layout effect
  when it mounts, before the passive effects that add its icons, and again
  whenever it resizes; `publishClassicyDesktopSize(el | null)` publishes or
  withdraws one by hand), else the viewport's. So an embedded desktop's
  icons are laid out inside it, by every dispatcher.
- A window with no record is placed again once its
  element is in the page, before it registers, so one that mounts with an
  embedded desktop (open at boot) opens in the desktop's box, not the
  viewport's that stood in on the first render.
- Nothing is left where it cannot be reached, since no scroll leads there.
  When the desktop resizes (`useClassicyDesktopResizeEpoch(elOrRef)`, a
  number that changes then; one shared `ResizeObserver` per desktop,
  `onClassicyDesktopResize`), a window out of the pointer's reach is held
  again (above) and a desktop icon none of which shows is drawn at the
  nearest place wholly inside (`holdClassicyDesktopIconLocation`; an icon
  still showing in part stays put). Both keep their stored places, so they
  are back where they were when the desktop grows again: a drag stores the
  place it leaves them at, a click stores nothing (above), and a press on a
  held icon draws it where it is held until the pointer moves it (the press
  is measured from the held box, so the drag starts under the pointer).

**The keyboard is the active window's**
(`Window/ClassicyWindowKeyboardFocus.internal.ts`). On 8.1, text typed into
Note Pad, the Finder brought forward from the Application menu (a key typed
then went to the Finder), Note Pad brought forward again from the menu or by
a click on its title bar: the next key went into its text where the
insertion point had been (8.5: the same after Command-Tab). In a page the
keys go to the element with the DOM focus, so a window:

- remembers the element of its contents that last had the DOM focus (never
  a box of its title bar or its own menu bar, which take the focus only for
  the keyboard's sake: a box is a Tab stop, but a press on it, like one on
  the title area, the frame or the grow box, moves no focus, so after a
  click on the zoom box the next key still goes into the text, as on 8.1),
  and, for a contenteditable host (SimpleText's Markdown, MDXEditor), the
  range its selection had when it lost the focus: a `focus()` alone puts a
  contenteditable's insertion point at its start in Chromium (and where the
  browser last had it in Firefox), so the range is put back after it;
- gives the focus up when it stops being the active window while the focus
  is still inside it (a click on another window's title bar and a switch by
  the palette or the chord move no DOM focus; a click on the desktop
  focuses the desktop's root, `tabIndex` −1, which takes it), so no key
  reaches a window behind;
- takes it back when it is the active window again, open and its
  application shown: a switch (the Application menu, the palette, the
  chord), a click on its title bar, the window in front of it or a dialog
  over it closing, its application shown again. With nothing remembered,
  or the remembered element gone, disabled or in a part the window hides
  (a tab panel not shown, an `inert` part), the focus goes to
  `initialFocusRef`, else nowhere;
- keeps it while it is collapsed (8.1: "d" typed into Note Pad while it was
  collapsed was in its text when it was expanded): a collapsed window's
  contents are clipped by its box (`overflow: clip`, which makes no scroll
  container, so a key typed into a field below the clip never scrolls the
  window's box and its title bar; the rule follows `.classicyWindowNoScroll`'s
  `overflow: hidden`, so it holds for a window with `scrollable={false}`
  too) and unpainted (`opacity: 0`, `pointer-events: none`), never
  `visibility: hidden`, which takes the focus from a field in them. They
  stay in the Tab order and the accessibility tree, as they stay in the
  window;
- takes it back, while it is the active one, when a press in it lands on
  nothing that takes the focus (a label, blank contents, a disabled
  control: the browser gives the focus to the desktop's root or the page)
  and is let go (the press's own `pointerup`, and, for a primary press,
  again at its click, which a touch's focus change comes before; a
  disabled control hears no `mousedown` or `mouseup`), unless the press
  selected text. The check is that press's alone: a right or middle press
  (no click) ends it at its release, a cancelled press at its
  `pointercancel`, another pointer's release or click is not its, and a
  primary press released with no click ends it at the next press anywhere,
  so a later press on the host page outside the desktop never hands the
  keyboard back to the window. "Selected text" is the press's doing too: the
  selection as the press found it is kept, and only an uncollapsed one the
  press made skips the take-back, so a word left selected in a rich-text
  document (the press on a label cannot change it: window contents are
  `user-select: none`) does not leave the keys on the desktop. 8.1's Find File kept "ab" typed into its name field
  through a click on its blank contents and one on its "Find items" label
  ("abcd"); only a click in another field moves the insertion point. The
  press's default is never prevented, so text selection works.

A menu never has the keyboard either (8.1: with a menu pulled down, and
after it is let go, the insertion point is still in the window): the press
on a menu title or item moves the DOM focus to it or the page, so when the
menus a press opened close, by a command, a second press on the open title
or a press elsewhere, the active window takes its focus back
(`useClassicyMenuKeyboardReturn(open, barRef)`,
`Menu/ClassicyMenuKeyboardReturn.internal.ts`, calling
`restoreClassicyActiveWindowKeyboardFocus()`). Every menu surface does it:
the screen menu bar, the contextual menu (`ClassicyContextualMenuProvider`,
a window's, an app's or a target's), a menu-bar extension's pull-down, a
window's own menu bar (the `window` placement: a focus on the window's own
menus does not count as the window's) and a Control Strip module's pop-up
(`ClassicyBevelButton`'s `onPopupOpenChange`). A title opened with Return
while it has the focus keeps it, and a focus that ended anywhere but on the
bar or the page is left alone.

The menu bar and the Control Strip never have the keyboard either (8.1:
Note Pad kept its insertion point after a click on the clock and after its
Sound module was held and let go): a press on the screen bar anywhere but a
menu title or item (the clock, which still toggles on its click, the empty
stretch, an extension's button) and any press on the strip (a module, the
tab, a scroll arrow, a disabled one included, which hands its press to the
strip under it, and the collapse box) moves no DOM focus
(`keepClassicyKeyboardOnPress`, their `mousedown`; an extension's item
takes it itself, since it is portaled into the bar from outside the bar's
React tree). A field on either surface (an `input`, `textarea`, `select` or
contenteditable in its own elements) still takes the focus from a press,
and a module's pop-up and an extension's pull-down are portals of their
own, whose controls take it as anywhere else. The keyboard stops among
them keep the keyboard's own way: Tab reaches a Control Strip module, the
tab, the collapse box, a scroll arrow while it is enabled (a disabled one
is no Tab stop) and an extension's button, and their keys work. The
menu bar's titles (`tabIndex` −1), the clock (no `tabIndex`) and the empty
stretch (no element of its own) are no Tab stops.

It never takes the focus from something already inside it, nor while a
modal window is up (`isClassicyModalWindowUp`; the modal's focus trap has
the keyboard). A modal keeps its focus trap; a floating extension window
(Apple Guide's, the Application Switcher's palette) neither remembers nor
gives up, since it is active beside the front application's window.
Collapsing and expanding a window change nothing of its keyboard: a focus
on its collapse box (a key just pressed it) stays there.

With the focus back in a text field, typing is typing
again: an Option chord typed into a text field is text entry by design, so
⌥Q after switching back to SimpleText goes to its text, as after a click in
it, and does not quit; click outside the text (or use the File menu) for
the command.

`onBeforeClose` is a close veto. It runs before every close that goes through
the window (the close box, Escape or ⌘-period on a modal), ahead of
`onCloseFunc`, the close sound and the `ClassicyWindowClose` dispatch. Return
or resolve `false` to keep the window open; a promise is awaited, so it can
show a "Save changes before closing?" alert first. `idealSize` is the
content-box size of the zoomed ("standard") state for `zoomMode="full"`
(HIGOS8 p.104), clamped to the desktop; without it the zoom fits the content.
Its percentages count from the room a full zoom fills (below), so
`["100%", "100%"]` is the screen-filling standard state, for a window whose
contents fill it (a text editor, which a content fit would leave at its
size): SimpleText's document windows pass it, as Mac OS 8.5's SimpleText
zooms to fill the screen.
The room a zoom fills, and the corner it is placed at, is the Window
Manager's default standard state, "the entire gray region on the main
screen, minus a three-pixel border on all sides" (Inside Macintosh:
Macintosh Toolbox Essentials, "The Window State Data Record"): the window's
own desktop (`classicyDesktopBox`) under its menu bar as drawn
(`classicyScreenMenuBarUnderside`; the `--menu-bar-height` band where none
is drawn), less `--window-zoom-margin` (three frame lines, 3 px) on every
side, the window's drop shadow counted (`classicyWindowShadowReach`), as
Mac OS 8.5's Note Pad zoomed to (3,23)-(635,475) with its shadow at 636 and
476 (`platinum-85-window-zoomed.png`). A zoom that fits its content keeps
its fitted size inside that room, placed at its corner; a one-axis zoom
(`horizontal`, `vertical`) fills that axis of it. A window's inline size
caps keep its frame and drop shadow (`classicyWindowFrameReach`, measured
off the window as drawn) the zoom margin clear of the desktop's right and
bottom edges: `max-height` is `max(100% - --window-max-height-reserve,
100% - <top>px - <reach>px - --window-zoom-margin)`, as far down as fits
from the window's top but never less than the reserve's cap, so a window
dragged low is not squashed below it, and `max-width` likewise from its
left (`100% - <left>px - <reach>px - --window-zoom-margin`), never less
than a full zoom's width, so a window dragged right is not squashed below
that. So a zoom is drawn at the
size it stores (a fill ends three pixels from the bottom with its shadow),
a window opened under the menu bar's band, or left taller or wider than a
desktop that shrank, still shows its frame and grow box, and a resize
(`computeClassicyWindowResize`'s `limit`) stops where the caps do, so it too
is drawn as stored. `bin/check-window-caps.ts` checks it in a browser.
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
placard-like face inside the window's frame, with no line across the top and
the figure's two rings right inside the border
(`.classicyWindowModalFixed`). Platinum's fixed alert has no title bar
either (HIGOS8 p.62, Figure 3-5, and Mac OS 8.1's Finder alerts): its
contents draw the alert's red rings (`ClassicyAlert`, §4.6). With no title
bar, such a modal has no close or collapse box to show, so pass
`closable={false}` (Escape then beeps) and `collapsable={false}`, and
dismiss it with its own buttons.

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

#### Platinum's window chrome (Mac OS 8.5, else 8.1)

Platinum draws its windows as Mac OS 8.5 does where 8.5 has the part, else
as 8.1 does (the two differ only where noted), pixel for pixel (references:
8.1 and 8.5 on Infinite Mac and HIGOS8's figures,
`packages/appearance/platinum/resources/screenshots/mac-os-8.1/`,
`mac-os-8.5/` and `higos8/`; `styles/windowChrome.css.test.ts` lays the
compiled sheet on each reference's box and compares the pixels).

- **Drop shadow.** One border width of black along the right and bottom of
  every window, starting two widths in from the top and from the left
  (`platinum-window-drop-shadow($color)`, three solid layers; #555555 for
  an inactive window). Raised parts that are no window (a table's column
  titles, the split view's divider, a placard's menu, the startup panel)
  keep a line from one width in (`platinum-raised-box-shadow`,
  `platinum-raised-border`).
- **Frame.** The ring between a document window's border and its contents
  is whole pixels, 8.1's four, along the sides and the bottom: Platinum
  sets `--window-frame-inset` to `--window-frame-inset-whole` on
  `.classicyWindow`, so the ring, the grow box, the placard bar and a
  modal's title bar all take it. The bevel is white and #999999 with its two
  far corners the face; the contents' border sits in a groove, #999999 and
  white, its top right and bottom left corners the face
  (`platinum-contents-groove`; 8.1 drew the bottom left one white). Its
  `layout.window.centering` is `"wholePixel"` (as is the Storybook
  `mirrored` package's): a centered window lands on whole pixels, a
  content-sized one (an alert, a dialog, a palette) is rounded up to a
  whole CSS pixel that is also a whole device pixel (at 2x Firefox drew a
  half-CSS-pixel edge's ring a device row thin), its minimum dropped from
  an axis once the window takes a size of its own (a resize or a zoom), and
  every window is shifted onto the device grid under a
  container at a fractional page offset (`useClassicyWholePixelWindow`), so
  its rings and shadow are crisp in Chromium and Firefox at 1x and 2x.
- **Document windows** (HIGOS8 p.104, Figure 5-6; the Finder windows). The
  window has no `padding-top`, and its title bar, border-box, fills
  `--window-title-bar-rows` from the border: twenty at the default metrics
  (the bevel's row and two of face above the stripes and boxes, the stripes
  on rows 4 to 15, four of face, the groove's row 20, the contents' black
  line on row 21), more when the Metrics tab's control size grows
  (`max(titleBarHeight + borderSize, controlSize + 8 × borderSize)`: three
  rows, the boxes' band, four of face and the groove's), so a box is never
  cut. The contents fill what the bar leaves, their lines included
  (Platinum's `--window-contents-chrome-height`), so the ring under them is
  8.1's four rows (white, two of face, the bevel's #999999). Collapsed,
  the window is the bar between the border's two lines, 22 rows.
  `ClassicyWindowFrame` draws a document window's chrome: the same bar, the
  bevel with its face-colored corners, the drop shadow, and its body in the
  ring and groove, its height a whole device pixel.
- **Control boxes** (8.1's and 8.5's Finder windows, identical; HIGOS8
  Figure 5-7). Each a control size square with a #888888 line along its
  top and left and a white one beyond its right and bottom (13 pixels at
  8.1's control size of 12), the #222222 frame (eleven) a pixel in, and
  inside it the registered face (`windowDither`: a white top left pixel,
  #CCCCCC along the top row and left column, a stepped diagonal ramp
  #999999 to #FFFFFF two diagonals a step, #888888 along the right column
  and bottom row; pressed, `windowControlBoxPressed`, Figure 5-7's pressed
  box), the zoom glyph's and the collapse glyph's lines the frame's #222222
  (`platinum-window-control-box`, `platinum-zoom-glyph`,
  `platinum-collapse-glyph`, at `--window-control-box-glyph-inset`). The
  close box's line is four pixels from the border, the zoom box spans R-32
  to R-20 and the collapse box R-16 to R-4.
- **Stripes and title.** A title bar's bands are ridges, a white row over a
  #777777 one, a pixel a row; each white row ends a pixel left of the dark
  row under it. The art (`windowStripes`, `windowStripesRed`) is one ridge
  laid as a tile two border widths square, never stretched, under two
  one-pixel columns of the bar's face that end the rows
  (`platinum-title-bar-stripes($tone, $ground, $face)`). A band's first
  column is five pixels after the border or the box's white line and its
  last five before the next box; beside a title it stops three pixels
  before the title's box and starts two after (`platinum-title-bar-bands`).
  The title is centered on the bar, not between its boxes (the band on the
  side with fewer boxes takes the difference,
  `--classicy-title-bar-lead`/`-trail` from the title bar), as 8.1 centers
  it on the window, and drawn in Charcoal 12 (`--chrome-text-font-size`,
  round(uiSize × 6/7): 12 at the default 14, following the Fonts tab): while
  the theme does not smooth fonts (8.5's "Smooth all fonts on screen", off
  by default; the Fonts tab, `typography.smoothFonts` and
  `smoothFontsSize`, `ClassicyFontSmoothing.ts`), in Platinum's one-pixel
  strike `"Charcoal 12"` (`--ui-font-chrome`), 1-bit, its caps on bar rows
  6 to 14, on whole device pixels (`--classicy-title-snap`), in a layer of
  its own (`will-change: transform`: in the window's opaque layer Chromium
  draws text with subpixel fringes, in a transparent one grayscale). A title too
  long for the bar is drawn condensed, each advance a pixel tighter, and
  truncated with an ellipsis (8.5; `classicyWindowTitleCondensed`). Menus'
  text, and a modal window's contents (`--ui-font` and `--ui-font-size`
  redefined there as the chrome's, the contents a layer of their own: an
  alert's message, push buttons, labels), take the same face and size; an
  alert's informative text and a floating window's title take the small
  chrome face, 8.5's small system font, Geneva 10 (`--ui-font-chrome-small`
  at `--chrome-text-small-font-size`, round(uiSize × 5/7); the title in
  bold). The strikes are Mac OS 8.5's own fonts from its install CD
  (Charcoal's sfnt hinted by FreeType's classic interpreter at its 'hdmx'
  advances, but for "w", from 8.1's captures; Geneva's NFNT 7227; bold as
  QuickDraw smears it), rebuilt by
  `packages/appearance/platinum/bin/pixel-strike.py` and pinned against
  8.1's and 8.5's captures by `platinumPixelStrikes.test.ts`. The Fonts
  tab's smoothing option is offered only while a package whose
  registration says `fontSmoothing: true` draws (Platinum).
- **Proxy icon** (8.5; 8.1 draws none). Only for a window that represents
  an item (`icon`: Finder's folder, disk and Trash windows; no control
  panel or Calculator window): the item's own small image, never its
  32-pixel icon scaled (Platinum registers Mac OS 8.5's System file small
  icons for the disk and the Trash, `disk-small.webp`,
  `trash-empty-small.webp`, `trash-full-small.webp`, and HIGOS8's folder),
  sixteen pixels square, on bar rows 3 to 18, four pixels after the left band's dark row
  and three before the title's box, centered with the title. Inactive, a
  folder's is drawn half way to white, each channel (c + 255) / 2; a disk's
  (`iconVolume`, `classicyWindowIconVolume`) is not drawn, the title keeping
  its place.
- **Header strip** (the Finder's item count, `header`; 8.5's Finder
  windows): inside the contents' black frame and groove, rows 21 black, 22
  white, 23 to 40 #DDDDDD, 41 #AAAAAA, 42 black (the contents' top line),
  the bevel's top right and bottom left corners the face
  (`platinum-window-header`); a list view's strip has no bottom line, the
  column titles following its bevel.
- **Inactive windows** (8.1 and 8.5): a #555555 border and drop shadow, the
  bar and the ring flat #DDDDDD with no bevel, stripes or boxes, the
  contents' #555555 line with no groove, the title #777777 (8.5's; 8.1's
  #6E6E6E), the header strip flat #EEEEEE (8.5's) between #555555 lines,
  the scroll bars empty #EEEEEE tracks between #555555 lines (each part's
  borders transparent over background layers from its border box, so no
  border corner blends two colors), the grow box flat, the placard bar
  faded (the package's rule; the base sheet's moved there); the contents
  are not dimmed. The base sheet dims nothing. `windowChrome.css.test.ts`
  lays these rules on 8.5's and 8.1's inactive Finder windows.
- **Modal dialog boxes.** The title bar is `--window-title-bar-rows`, its
  parts three rows down. The face is #DDDDDD (`--color-system-02`). A
  movable box draws HIGOS8 Figure 3-2's frame: the bar beveled white and
  #999999, and two rings around the contents, #DDDDDD and #555555, then
  white and #999999; a fixed one Figure 3-3's (the outer ring's light side
  #BBBBBB). An alert box's red frame replaces both (§4.6). A group box's
  title in a dialog is backed by the dialog's face. A push button's bevel
  is 8.1's (the face then white along the top and left, #AAAAAA then
  #777777 along the bottom and right), the default ring #DDDDDD and
  #AAAAAA along its top and left, #777777 and #AAAAAA along its bottom and
  right, inside the black; a disabled push button keeps its own #DDDDDD
  face, its frame and title #888888 (HIGOS8 Figure 2-3). A focus ring is
  drawn only for the keyboard's focus (`:focus-visible`; a dialog opened by
  the mouse draws none).
- **Floating windows** (`windowType="utility"`; 8.5's floating windows,
  8.1's About Help and HIGOS8 Figure 5-4 but for three colors):
  `platinum-windoid`, a black line and a one-pixel bevel with no ring of
  face, its top right and bottom left corners the face (8.1's top right is
  white), a bar a control box tall (`window.utilityTitleBarHeight`, 10)
  with the boxes against its ends (10-pixel footprints, an 8-pixel #222222
  frame around a six-pixel face, `windowUtilityControlBox`, pressed
  `windowUtilityControlBoxPressed`) and three rows of raised dots between
  them (white, then #777777 down and to the right, 8.5's; 8.1 drew
  #555555; whole dots only), and the contents' border in a #999999 and
  white groove (8.1's light side #EEEEEE). Each dot's white pixel is the
  registered `windowUtilityTexture` art laid as the cell's tile, the cell
  three border widths square (`--window-utility-dot-cell`, never the
  theme's texture knobs); its shade is the theme's. With a title
  (`utilityTitle`) the bar is a row taller above and below the boxes, as
  Mac OS 8.5's Application Switcher draws it, the title in the small font,
  bold. Dragged or resized, every window draws the dotted outline alone.
- **Menu bar.** Mac OS 8.5's, pixel for pixel (`_MenuBar.scss`; 8.1's is
  the same but for two corner pixels): twenty rows, the face between a
  raised bevel, white along its top row and left column, #999999 along its
  row 18 and right column, then one black row; the screen's rounded
  corners over its ends (8.5's pixels, background layers); its height is
  the band windows keep clear of (the control size and
  `menuBar.bandBorders` border widths, 20 at the default metrics), so the
  bar drawn, the drag's top bound and the opening and zoom floors are one.
  Each title is a full-height box whose text's pen lies `menuBar.titleGap`
  (13) after the last title's advance, so the strides are the titles'
  Charcoal 12 widths and 13 (File 35, Edit 36, View 45, Special 59), the
  caps on rows 5 to 13; the Apple menu's apple (`appleMenu`, 8.1's and
  8.5's 12 × 15 pixels at their own size) on columns 17 to 28
  (`menuBar.appleTitleStart`/`-End`), File's pen on column 43. An open
  title is highlighted over rows 0 to 18, `menuBar.titleInset` (9) either
  side of its text, wider than its box (#6666CC on row 0, #333399, #000088
  on row 18: the theme's `--color-theme-04` to `-06`, as 8.1's capture
  shows them through its display curve), its text white, and its
  pull-down hangs from the bar's black row, the menu frame's top border,
  its left side under the highlight's.

#### Zoom rectangles

A window opened from an icon zooms out of it, and a folder's window zooms
back to its icon when it closes, with the Finder's outline rectangles
(story 0230-n6c; `Window/ClassicyZoomRects.ts`). Measured in Infinite Mac
(Mac OS 8.1 and System 7.5, every frame read off the emulator's canvas at
the display's rate; the captures cited are in
`packages/appearance/platinum/resources/screenshots/zoom-rects/`, never
published) and documented by the Drag Manager's `ZoomRects` (Apple's
patent US5754178, which reproduces the Drag Manager reference: "gray
dithered rectangles incrementally toward the destination rectangle", at
most one step per tick, `kZoomAccelerate` making each step larger than the
last):

- **The path.** From the icon's box (step 0: the icon's image, not its
  label) to the window's (step `steps`), step k lies
  `(growth^k − 1) / (growth^steps − 1)` of the way
  (`classicyZoomFraction`), each step `growth` times the one before; both
  Finders measured lay 11 steps of 1.4. Rectangles are whole pixels
  (`computeClassicyZoomRects`).
- **Opening** draws steps `firstStep` … `steps − 1`, then erases them all a
  tick after the last, when the window is drawn. It ends at the window's
  whole box, its frame, title bar and drop shadow (`classicyWindowZoomRect`:
  the border box with its outer `box-shadow`), where Mac OS 8.5's Finder's
  ends: opening Macintosh HD, its six rectangles head to (7,25)-(423,271),
  the frame (7,25)-(422,270) with its shadow, the box its close starts from
  (`mac-os-8.5/open-from-desktop/`, `mac-os-8.5/close-to-desktop-icon/`;
  the window-core track's round 3). 8.1's ended at the content area instead
  (`classicyWindowContentRect`: the union of its own menu bar, header,
  contents with their scroll bars, and placard, inside the frame and below
  the title bar; `[45,89,421,249)` for a window whose frame was
  `[40,68,427,255)`, `mac-os-8.1/open-from-window/`). Mac OS
  8.1 (Platinum, `firstStep` 5) draws the six steps nearest the window and
  keeps them all (`trail` 0): 100 ms at 60 Hz. System 7.5 (`firstStep` 0,
  `trail` 4) draws all 11, erasing each four steps after it is drawn: 183 ms
  (widths 39, 43, 47, 55, 64, 75, 95, 119, 156, 205, 275, the last six
  8.1's, `system-7.5/open-from-window/`).
  Until then the window is laid out but transparent
  (`classicyWindowZoomHidden`: `opacity: 0`), as the Finder drew it after its
  rectangles; it is in the store, focused and given the keyboard as soon as
  it opens, and it takes the pointer: a click made during the zoom (a third
  click after the double-click) lands on the new window, never on the
  window or desktop under it, as the Mac queued it for the window drawn
  next. The hidden state sets only the opacity, so a floating window (§11,
  drawn in the floating layer with an inline `pointer-events: auto`) zoomed
  this way takes the pointer too; no icon opens one today.
- **Pacing.** The first rectangle is drawn at once, with the window's box
  known (in the window's layout effect), and the display frame that shows it
  starts the clock. Each later frame (`requestAnimationFrame`) draws the next
  step once its tick is due (`1000 / rate` ms after the one before, within a
  quarter of a tick), never more than one a frame, as `ZoomRects` drew one a
  tick: one a frame at 60 Hz, one every other frame at 120 Hz, and a frame
  the page is late to draw delays the rest without skipping or bunching any.
  A page with no display frames paces by a timer at `1000 / rate` ms; a
  hidden page draws no zoom.
- **Closing** (a window with `zoomIconPath`) draws the same steps the other
  way, `steps` … `firstStep + 1`, from the window's whole box (its frame,
  title bar and shadow, `classicyWindowZoomRect`, read as it goes) toward
  the icon, after the window is gone (8.5: first (7,25)-(423,271); 8.1: widths 387,
  286, 213, 161, 124, 98 from the frame `[40,68,427,255)`,
  `mac-os-8.1/close-to-window-icon/`, and the same steps to a desktop icon,
  `mac-os-8.1/close-to-desktop-icon/`; 7.5 the same way with its trail of
  four, `system-7.5/close-to-window-icon/`). The icon is the one
  for `zoomIconPath`, else the nearest enclosing folder's or drive's that
  shows (`findClassicyZoomIcon`; 8.1 zoomed a window whose parent window was
  closed to the disk's icon, `mac-os-8.1/close-after-parent/`): a desktop
  icon, an icon in an icon view or a row of a list view, counted only where
  its window shows it (not scrolled out of its window's box); one covered by
  another window counts (8.1 zoomed to an icon under a Stickies note,
  `mac-os-8.1/close-to-covered-icon/`). None found, no zoom. It runs a tick
  after the window leaves the DOM, and only when the window's record is
  `closed` then (not for a window unmounting open, StrictMode's phantom
  detach, or a folder renamed under a new id).
- **Close All** (File ▸ Close All Windows in a Finder window) closes every
  folder window at once and zooms back only the window it was chosen from
  (else the focused one); the others close with no zoom
  (`skipClassicyWindowCloseZoom`, internal). Measured: 8.1's Option-click on
  a close box erased all three windows in one frame and drew one zoom, the
  clicked window's, back to its disk icon (`mac-os-8.1/close-all/`).
- **The open zoom ends early** when the window closes, unmounts or opens
  again during it: its rectangles go and the window is no longer hidden; an
  effect torn down and run again at once (StrictMode) starts the same zoom
  over.
- **Menu opens zoom too.** Mac OS 8.1's File ▸ Open (⌘O) on a selected icon
  and its contextual Open zoomed from the icon exactly as a double-click
  (`mac-os-8.1/file-open/`, `mac-os-8.1/contextual-open/`). Classicy's one
  menu open of an icon, the Trash's contextual Open, records the Trash
  icon's origin the same way.
- **Launching** an application from its icon (a desktop app shortcut, or a
  document or application opened from a Finder window or the desktop) zooms
  from the icon to the whole desktop, only when the open started the
  application (8.1: opening a document in SimpleText while it ran drew none,
  `mac-os-8.1/launch/` and `mac-os-8.1/document-in-running-app/`;
  `withClassicyLaunchZoom`, `ClassicyLaunchZoom.ts`, compares the open apps
  before and after the dispatch). The started application's windows that
  open while it runs wait for it (hidden the same way) and are drawn when it
  ends, as 8.1 drew SimpleText's window after its zoom; they open without a
  zoom of their own. Quitting draws none (`mac-os-8.1/quit/`).
- **Not zoomed:** a folder whose window is already open (it comes to the
  front, expanded if collapsed: `ClassicyAppFinderOpenFolder`; 7.5 drew none,
  `system-7.5/reopen-open-folder/`, and neither did 8.1, from a desktop icon
  or an icon in a window, observed on Infinite Mac in the feature-review
  integration), a window opened by
  anything but an icon (a restored session, a direct
  `ClassicyAppFinderOpenFolder` with no source), a package that has not opted
  in, and a user who prefers reduced motion (`prefers-reduced-motion:
  reduce`: no rectangles, the window drawn at once).

**The open path carries the source.** An icon that opens a window passes its
zoom origin, `ClassicyZoomOrigin` (`{ rect, desktop }`: its image's box in
viewport pixels and the `.classicyDesktop` it is on, `classicyZoomOriginOf`),
on the open path: `ClassicyIcon`'s `onClickFunc(origin)`,
`ClassicyFileBrowser`'s `dirOnClickFunc(path, origin)` and
`fileOnClickFunc(path, origin)` (from the icon view's icon, or the list
view's row, found by its path, `classicyZoomOriginForPath`), and
`ClassicyDesktopIcon`'s `onOpenFilePath(path, origin)`, by the mouse and by
the keyboard (Enter on an icon, Return in a list), and only when there is
one (a call without it keeps its old arguments). Whoever opens the window
records it for the window just before the open dispatch:
`noteClassicyWindowZoomSource(appId, windowId, origin)` (Finder's
`openFolder`, the desktop's folder and drive icons, the Trash's contextual
Open, for a window not open yet). The window takes it
(`takeClassicyWindowZoomSource`, once, within `CLASSICY_ZOOM_SOURCE_TTL_MS`,
1 s) when it becomes open, mounting open or going from closed to open, in a
layout effect, so it never shows before its rectangles. Nothing goes in the
store: no action, record or persisted byte changes. A host app opening its
own window from its own icon does the same:

```ts
noteClassicyWindowZoomSource("Notes.app", "note-1", classicyZoomOriginOf(iconEl));
dispatch({ type: "ClassicyAppOpen", app: { id: "Notes.app", name: "Notes", icon } });
```

`playClassicyZoomRects({ desktop, icon, window, direction, settings?, onEnd? })`
draws one (null when it draws nothing; else `{ durationMs, cancel }`), and
`playClassicyLaunchZoom(origin, appIds?)` the launch.

**The package opts in and draws the look.** The rectangles are drawn in a
layer the core appends to the desktop (`classicyZoomRects`, `aria-hidden`:
absolute, covering the desktop, no stacking context), outside React, one
element per rectangle (`classicyZoomRect`, part
`data-classicy-part="zoom-rect"`, base `z-index` 1000: over windows, the
menu bar, the Control Strip and contextual menus, as `ZoomRects` drew on the
whole screen; under open pull-down menus), each carrying the desktop's
corner from its own as `--classicy-pattern-origin-x` / `-y`. The core draws
no look, so the zoom is opt-in: a package that wants it sets its themes'
`zoomRects.enabled` to 1 (a package's own knob, not on the core floor; the
core reads it with a fallback of 0, `readClassicyZoomRectsSettings`) **and**
draws the part in its stylesheet. A package that sets neither (a host's own
package written before this release, Storybook's probe) has no zoom: no
rectangles and no hidden window. The opt-in follows the drawing package
(story 0235-xgi, §8, "A theme drawn under another package"): a theme that
carries its own package's `enabled: 1` draws no zoom under a package that
has not opted in, and only a theme's own edit (0, say) overrides the
drawing package's value. Platinum and System 7 opt in and draw it in
`_ZoomRects.scss`: Platinum Mac OS 8.1's two-pixel frame
(`mac-os-8.1/style/`), System 7 the 7.5 Finder's one-pixel frame
(`system-7.5/style/`, four kept at a time), both the 50% checker in XOR
laid from the desktop
(`mix-blend-mode: difference`, the selection rectangle's pen:
`platinum-xor-checker-frame` in Platinum's `_mixins.scss`, System 7's
`xor-checker-frame` in `_checkerFrame.scss`), sized by the knobs
`zoomRects.width` and `zoomRects.tileSize` (on the core floor at Platinum's
values, so a theme of another package drawn under Platinum still sizes
them). The path and pace are the
structural `zoomRects` knobs the core reads from the desktop: `steps`,
`growthPercent` (each step's length over the last's: 140, the growth of
1.4), `firstStep`, `trail` (rectangles kept; 0 keeps all) and `rate` (steps
per second), whole numbers like every knob, on the core floor at Mac OS
8.1's values (11, 140, 5, 0, 60), System 7 overriding `firstStep` 0 and
`trail` 4 (§8, "Package knob families").

**Not measured.** The emulator's pace equals a real Mac's as far as the
Finder waits on ticks: one rectangle came each 1/60 s frame in both systems,
as the Drag Manager's one step per tick says, so the 100 ms (8.1) and 183
ms (7.5) are taken as the real pace on any machine fast enough to draw a
step a tick. The Finder's own icon box was a few pixels larger than the icon
(7.5's first rectangle, 39 × 34 around a 32 × 32 icon); Classicy starts from
the icon image's box. 8.1's desktop icons started their zoom from a box
offset from where the icon was drawn (Infinite Mac lays the disks out for
its screen size; `mac-os-8.1/open-from-desktop/`); Classicy starts from the
icon. 8.1 drew no zoom from an already-open folder's icon, as 7.5 drew
none (the window only came forward).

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
| `variant` | `"document" \| "utility"` | default `"document"` (side bands around the title); `"utility"` draws the windoid's center band and no title text, unless `utilityTitle` |
| `modal` | `boolean` | adds `classicyWindowTitleBarModal`; never a zoom box |
| `onClose` / `onZoom` | `() => void` | each draws its box (a `data-classicy-control` wrapper) and is called, with no arguments, by a click, Enter or Space |
| `onZoomKeys` | `(keys: ClassicyZoomBoxKeys) => void` | draws the zoom box like `onZoom` and is called instead of it, with `{ option, shift }` held at the click, Enter or Space |
| `utilityTitle` | `boolean` | the `"utility"` variant draws `title` between its two bands (no proxy icon), the bar marked `classicyWindowTitleBarUtilityTitle` |
| `onCollapse` | `(e: MouseEvent<HTMLDivElement>) => void` | draws the collapse box; called by its click |
| `onCollapseKey` | `() => void` | Enter or Space on the collapse box; without it those keys click the box |
| `onTitleMouseDown` / `onTitleDoubleClick` | handlers | on the title area, the drag handle |
| `className` / `style` | passthrough | onto the root |

The structure is two SCSS mixins in `Window/ClassicyWindowTitleBar.scss`
(`classicy-window-title-bar`, `classicy-window-title-bar-active`) that
`ClassicyWindow.scss` and `ClassicyWindowFrame.scss` include under their own
roots, so the title bar's selectors are `.classicyWindow .classicyWindowTitleBar …`
or `.classicyWindowFrame .classicyWindowTitleBar …`. Rendered on its own,
outside a `ClassicyWindow` or `ClassicyWindowFrame`, the title bar is
unstyled. Platinum draws the stripes with `platinum-title-bar-stripes` and
places the bands with `platinum-title-bar-bands` (§4.1, "Platinum's window
chrome"; §5, "System art"). The control boxes are `role="button"` elements named
`"Close"`, `"Zoom"` and `"Collapse"` (`aria-label`).

### 4.2 Buttons & toggles

| Component | Key props (\* = required) | Notes |
|---|---|---|
| `ClassicyButton` | `isDefault?`, `disabled?`, `depressed?` (draw it held down, e.g. while its menu is open), `onClickFunc?`, `buttonShape? ("rectangle"\|"square")`, `buttonSize? ("medium"\|"small")`, `buttonType?`, `padding?/margin? ("sm"\|"md"\|"lg"\|"xl")` | forwardRef to `<button>`; accepts remaining button HTML attrs. Each `padding` class names its horizontal padding `--classicy-button-padding-inline` (both sides in the base sheet), so a package can move part of it from one side to the other and keep the sum (System 7's `pushButton.labelShift`) |
| `ClassicyBevelButton` | `mode? ("push"\|"toggle"\|"radio"\|"popup")`, `bevelWidth? ("small"\|"medium"\|"large")`, `icon?`, `on?`, `mixed?`, `onChangeFunc?(on)`, `popupArrow? ("small"\|"large")`, `popupDirection? ("horizontal"\|"vertical")`, `menuItems?` (`ClassicyMenuItem[]`), `popupContent?`, `popupTrigger? ("click"\|"hold")`, `popupPlacement? ("below"\|"right")`, `popupAlign? ("start"\|"center")`, `popupAnchorInset?` (`{top?, bottom?, left?, right?}`, or a function of the button returning one, called each time the surface opens), `popupHoldDelayMs? (500)`, `onPopupOpenChange?(open)` (the pop-up surface opened or closed, however it was; after the commit), `square?` (square bevel, as in a toolbar), `iconAlt?` (the icon's alt text; omit when the button has a text label), `className?` | auto-squares inside a toolbar. With `menuItems` (or `popupContent`, e.g. `ClassicyPopUpSlider`) it opens a Platinum menu below or to the right of itself (HIGOS8 p.32), flipping when there is no room. `click` trigger (default in `popup` mode): quick click = sticky menu, press held past the hold delay = standard press-drag-release menu. `hold` trigger (default in other modes): click keeps the button's own behavior, a long press shows the options (tool palettes), and a press let go anywhere (or lost) before the hold delay opens nothing. Enter/Space or Down Arrow open it from the keyboard |
| `ClassicyHelpButton` | `onClickFunc?`, `label? ("Help")`, `disabled?`, `id?`, `className?` | HIG Help button (HIGOS8 p.86): 20 × 21 small-bevel button with the help glyph (system-art key `helpButton`); `label` is the accessible name. Place it lower left aligned with the push buttons (`margin-right: auto` in a right-aligned row), else upper right. `ClassicyAlert`'s `help` button role renders it |
| `ClassicyButtonToolbar` / `ClassicyButtonToolbarGroup` | `children` *, `size? ("large"\|"medium"\|"small")` (toolbar only; default `"large"`), `className?` | auto dividers between groups; roving-tabindex keyboard nav |
| `ClassicyCheckbox` | `id` *, `checked?`, `mixed?`, `disabled?`, `onClickFunc?(checked)`, `label?`, `labelPosition?`, `labelSize?`, `mark? ("check"\|"x")`, `isDefault?` | `mark="x"` draws an ✕ instead of the checkmark, for locales where a checkmark is not acceptable (HIGOS8 p.28); `isDefault` draws the checked box in the theme accent |
| `ClassicyRadioInput` | `name` *, `inputs` * (`{id, label?, checked?, disabled?, trailing?}[]`; an item's `id` is its `<input>`'s DOM id, so give a group ids of its own, never a bare `on`/`off` another panel may share; `trailing` draws controls on the item's line after its label, `classicyRadioInputTrailing`, as Server Options' "every [24] [hours]" does), `onClickFunc?(id)`, `align? ("rows"\|"columns")`, `label?` | `align` defaults to `"rows"` (side by side); `"columns"` stacks the buttons in one column |
| `ClassicyDisclosure` | `direction?`, `label?`, `labelSize?`, `labelPosition? ("left"\|"right")`, `children` | collapsible section; `labelPosition="left"` puts the text before the triangle (default `"right"`) |
| `ClassicyTriangle` | `direction?`, `open?`, `defaultOpen?`, `onToggle?`, `interactive?` | disclosure triangle primitive |
| `ClassicyLink` | `href?`, `disposition? ("classicy"\|"browser"\|"browser-new")`, `event?`/`eventData?`, `onClickFunc?`, `disabled?` | real `<a>`; plain clicks dispatch `ClassicyDesktopOpenUrl`, modifier/middle clicks fall through to the browser; `event` form dispatches an internal action instead (anchor gets `role="button"`) |

### 4.3 Text & value inputs

| Component | Key props (\* = required) | Notes |
|---|---|---|
| `ClassicyInput` | `id` *, `onChangeFunc?`, `onEnterFunc?`, `onFocusFunc?`, `labelTitle?`, `labelPosition?`, `placeholder?`, `prefillValue?`, `type?`, `disabled?`, `analyticsPrivate?` (its `selected` analytics event carries neither the text typed nor the prefill; Find File's fields, which hold search words, set it) | forwardRef to `<input>`; carries the `selected` state while focused with a selection running to its text's end, and `--classicy-input-selection-start` and `data-classicy-selection` (`all` or `tail`) with it (§4.0.1). The selection is read once a new value has committed, never in an `input` listener: a read there re-rendered the field with its old value between the browser's listeners, and text typed or pasted over a selection was lost |
| `ClassicySpinner` | `id` *, `minValue? (0)`, `maxValue?`, `prefillValue?`, `onChangeFunc?`, `onEnterFunc?` (Return in the field), `labelTitle?` | number field with little arrows. Holding an arrow speeds up tenfold for every 3 s it stays held (steps of 1, 10, 100…) |
| `ClassicyLittleArrows` | `onStep(dir: 1\|-1, heldMs)` *, `disabled?`, `upLabel?`, `downLabel?`, `repeatIntervalMs? (120)`, `focusTarget?: RefObject<HTMLElement>` | standalone stepper, press-and-hold repeat; pair with its content inside a `classicyLittleArrowsGroup` element. A mouse press never takes focus from a focused sibling in the group (the ring and bevel are `:focus-within`); `focusTarget` makes it focus the field instead |
| `ClassicySlider` | `id` *, `value` *, `min?/max?/step?`, `orientation?`, `onChangeFunc?`, `onCommitFunc?(value, { lost })`, `tickInterval?`, `tickLabels?`, `snapToTicks?`, `ghost?`, `indicatorDirection? ("down"\|"up"\|"left"\|"right"\|"nondirectional")`, `highlighted?`, `valueLabel?`, `ariaLabel?` | the thumb points down (horizontal) or left (vertical) by default, or is a pointless knob with `"nondirectional"`; `highlighted` draws the thumb pressed (Platinum); `ghost` draws a ghost indicator that follows the pointer while it drags, and under a package whose layout says `slider.thumbDrag: "onRelease"` (Platinum, §8 "Layout declarations") the indicator stays put meanwhile and the value changes, once, on release (live otherwise; a slider without a ghost always drags live, the HIG's "live feedback"); on a vertical slider the ghost travels up the track, where the indicator lies across it. A mouse or pen press (first button) is the slider's own, not the browser's: its `mousedown` default (the engine's range drag) is prevented, while the `pointerdown`, `mousedown` and `mouseup` still reach the page; a press on the thumb grabs it where it is, so a press that never moves changes nothing, in every engine (Firefox moved the thumb to the pointer on every press), and the value follows the pointer's travel from there, on the step grid; a press on the track puts the thumb's center under the pointer (onRelease: the ghost) and drags from there; the input captures the pointer, so the release reaches it, and a drag that loses the capture, sees a move with the button up or a release only the document hears ends where it is; the value is set through the input's prototype setter with a synthetic `input` event (which `onChangeFunc` receives), and a `change` event is dispatched by hand on a release that moved it. Touch, the keyboard and the wheel stay the browser's; `valueLabel` is the readout and screen-reader value text (defaults to the number); `ariaLabel` names a slider with no visible label. A vertical slider's track is the horizontal channel turned a quarter, and its length is `--slider-vertical-min-height` (`controlSize × 8`, 96 px under Platinum) in a container with no set height; given a height (`style`, or its container's), the track grows to fill it, less its label and the readout below it, and is never shorter; it is centered in its container, its track nudged onto the pixel grid by `left` (under half a pixel, as a submenu's wrapper; `nudgeClassicyOntoPixelGrid`) after every render. With ticks they run beside the track, and tick labels beside their ticks. The look is the package's: Platinum draws the HIGOS8 figures pixel for pixel (Figures 2-18 and 2-19 at rest: a 7 px etched channel with one-pixel pixel-art ends, a 15 × 16 pixel-art indicator in the theme's lavender ramp lit from the top left, its flat side 3 px past the channel and its point 6 px past it, Figure 2-18's 3 × 8 tick marks; the 1996 draft's Figure 13, a four-gray screenshot whose grays are the ramp's, for the vertical channel and the left-pointing indicator, which is lit from the top left too, not the down one turned; the up- and right-pointing indicators, which no figure draws, lit by the same rule; pressed or highlighted, the same art every ink a step down the ramp, Figure 2-17's tone, since that figure is 2-18's slider resampled a row and a column larger; a pointless knob centered on the channel, turned under the same light on a vertical one; a gray ghost; the `slider` knob family, every placement derived from it), its channel's three flat rows reading `--classicy-slider-track` (an image, e.g. a `linear-gradient`) first, which the color picker sets on its channel sliders. The base sheet resets Firefox's thumb border and 0.5em corner radius, which would clip a package's thumb art round, and raises the track layer (`z-index: 1`, the stack `isolation: isolate`) above the tick rail, so a thumb overhanging the input is never painted under a tick |
| `ClassicyTextEditor` | `content?`, `prefillValue?`, `onChangeFunc?`, `autoHeight?`, `border?`, `labelTitle?`, `fitsScrollBars? (false)` | plain textarea. `autoHeight` grows the field with its text, at least three control heights: by CSS `field-sizing: content` where the browser has it (Chrome 123), else the editor sets the field's height to its scroll height whenever the text, the field's width or a loaded font changes (Firefox, Safari, Chrome 120–122), and removes it with `autoHeight`. `fitsScrollBars` keeps both bars drawn (`fits`) while the text fits, for a document editor that fills its window; SimpleText passes the package's declaration (`useClassicyFitsScrollBars()`), so its plain-text window keeps its bars under System 7 |
| `ClassicyRichTextEditor` | `content` *, `onChangeFunc?(markdown)`, `editorRef?` | MDXEditor-backed markdown |
| `ClassicyFileInput` | `id` *, `accept?`, `multiple?`, `maxFiles?`, `maxFileSizeMb?`, `onChangeFunc?(files: File[])` | forwardRef handle `{ addFiles(File[]) }` |
| `ClassicyDatePicker` | `id` *, `onChangeFunc?(date)`, `prefillValue?`, `minValue?/maxValue?`, `utc?`, `showCentury?`, `order?` (`"mdy"` default, `"dmy"`, `"ymd"`, `"myd"`, `"dym"`, `"ydm"`), `separator?` (`"/"`), `leadingZeroMonth?`, `leadingZeroDay?` (Date Formats' short date) | defaults to the Classicy virtual clock (`DateAndTime.dateTime`); re-syncs when `prefillValue` changes to a different moment; reads and writes the Date's local fields, or with `utc` (default `false`) its UTC fields, taken as given with no zone or daylight-saving change (pass `prefillValue` and the bounds in that frame; Date & Time passes the clock's wall time this way). The year shows its last two digits, Mac OS 8.1's default short date ("11/25/26"), and two digits typed are a year of the date's own century; `showCentury` (default `false`) shows and takes all four. A month or year step, or a typed month, keeps the day inside the month (January 31 a month on is February 28). Each field is sized for its digits; leaving a field shows the date it holds and reports nothing (each keystroke was reported) |
| `ClassicyTimePicker` | `id` *, `onChangeFunc?(date)`, `prefillValue?`, `minValue?/maxValue?`, `utc?`, `hourCycle?` (`"h12"` default: 12, 1 … 11; `"h11"`: noon and midnight at 0:00; `"h23"`: the 24-hour clock, no am/pm pop-up), `leadingZeroHour?`, `separator?` (`":"`), `periodLabels?` (`{ am, pm }`, default `"am"`/`"pm"`) (Time Formats) | defaults to the Classicy virtual clock, like the date picker; re-syncs when `prefillValue` changes to a different moment; `utc` as the date picker's (a 2:30 the browser's zone skips shows as 2:30). Minutes and seconds show two digits ("3:03:54", as 8.1's Date & Time), a field keeping what is typed until it is left; each field is two digits wide; leaving a field reports nothing |
| `ClassicyPopUpMenu` | `id` *, `options` * (`{value, label, icon?, dividerBefore?, disabled?}` or `{groupLabel, options}` entries; `dividerBefore` draws a divider, a `ClassicySeparator`, above that item in the open menu, starting a group as Find File's location and date pop-ups do; ignored on the first item; each package draws it as its menus' divider; `disabled` dims the item, `aria-disabled` and the `disabled` state class, drawn as each package's dimmed menu text: never highlighted by the pointer, passed by the arrow keys, Home, End and typing, a click on it closes the menu with no change, and the menu opens on the first item that can be chosen when the current one is dimmed (HIG7 p.83; Find File's "in the Finder selection")), `selected?`, `onChangeFunc?`, `size? (incl. "mini")`, `label?`, `disabled?`, `analyticsPrivate?` (its `selected` analytics event names neither the item chosen nor the options nor the current choice: Find File's location pop-up, whose choices name the user's disks, sets it), `reportRepick?` (re-picking the current item calls `onChangeFunc` too, for a choice that is also an action: Date & Time's Region, whose one region puts its formats back; default `false`, a native `<select>`'s behavior) | Platinum select; a divider is a decorative `ClassicySeparator` (`role="presentation"`: a listbox holds options only); group entries render `<optgroup>`-style titled, non-selectable runs. A list too long for its space scrolls as Mac OS menus do (HIG7 pp.78, 83), with no scroll bar: an indicator over the first or last row while items lie hidden past that end (`data-classicy-part` `menu-scroll-up` / `menu-scroll-down`, `.classicyPopUpMenuScrollArrow` + `Up`/`Down`, `aria-hidden`, a fixed-position sibling of the list that the package draws), and the list scrolls a row at a time while the pointer rests on one; the wheel over an indicator scrolls it (by rows for a wheel that counts lines), and the keyboard's highlight scrolls it clear of the indicators (scroll padding a row tall). Opened aligned and scrolled, the selection never lands under an indicator: it sits a row in from that end |
| `ClassicyListBox` | `id` *, `options` * (`{value, label, icon?, disabled?, depth?}[]`; `depth` indents the row one icon's width a level, published as `--classicy-listbox-depth`, as Find File's path pane does), `selectionMode? ("single"\|"multi")`, `selected?: string[]`, `onChangeFunc?(values)`, `onActivateFunc?(value)` (double-click/Enter), `visibleRows?`, `label?`, `disabled?` | List Manager scrolling list; multi = plain-click replaces, ⌘/Ctrl-click toggles, Shift-click/Shift-arrows extend; selection follows the keyboard. Its vertical bar shows while the rows overflow, or always (in the `fits` state while they fit) under a package whose layout says `scrollBar.listFitsBars` (else `fitsBars`) `"shown"` (§8; Platinum and System 7). With nothing selected, Down Arrow selects the first row and Up Arrow nothing (Mac OS 8.1); a selected row is the Highlight Color (§8, `--color-highlight-text`). Rows are `--classicy-listbox-row-height` apart (base: the control row plus a border, 19 px; Platinum: the control row, 18 px, 8.1's List Manager pitch in Easy Open's and Standard File's lists; System 7: `listBox.rowHeight`, 16), and the list is at most `--classicy-listbox-rows-height` tall (the visible rows; Platinum and System 7 add their frame outside them, as the List Manager does, so they show whole: six Platinum rows are 110 px, Easy Open's, six System 7 rows 98). A row's label is one row tall under Platinum (`line-height` the row's), so a list whose rows fit has nothing to scroll and its bar stays in `fits`; `node bin/check-list-geometry.ts --port <n>` measures that, and Easy Open's 437 x 278 box, in a served static Storybook |
| `ClassicyComboBox` | `id` *, `options` * (flat options and/or `{groupLabel, options}` groups), `prefillValue?`, `filter? ("startsWith"\|"contains"\|false)`, `freeText? (true)`, `onChangeFunc?(text)`, `onSelectFunc?(value, option)`, `placeholder?`, `label?`, `disabled?` | editable field + arrow; suggestion menu reuses the PopUpMenu look/flip logic and its scroll indicators; focus stays in the input (`aria-activedescendant`) |

### 4.4 Labels, grouping, display

| Component | Key props (\* = required) | Notes |
|---|---|---|
| `ClassicyControlLabel` | `label?` (text or rich content, a `ReactNode`), `labelFor?`, `id?` (the `<label>`'s id, for `aria-labelledby`), `labelSize?`, `icon?`, `direction?`, `disabled?`, `onClickFunc?` | renders nothing when label empty; the row is a focusable `role="button"` only with `onClickFunc` |
| `ClassicyControlGroup` | `children` *, `label?`, `title?` (`ReactNode`; overrides `label`), `backgroundColor?` (painted behind the title so it masks the frame line; match the surface the group sits on; default: the package's window face, Platinum `var(--color-system-03)`), `variant? ("primary"\|"secondary")`, `checkboxTitle?`, `popUpMenuTitle?`, `columns?`, `layout? ("default"\|"form")` | fieldset-style group; title can be a checkbox or popup. `layout="form"` is the HIG two-column label/control grid (labels 5px from fields, rows 6px apart; give controls `labelPosition="left"`) |
| `ClassicyControlGroupFormRow` | `children` *, `justify? ("start"\|"end")` | full-width row inside a `layout="form"` group for anything that is not a label/control pair (checkbox, push button, text); `end` puts a button at the group's lower right |
| `ClassicyControlGroupStack` | `children` *, `className?` | column of group boxes 12px frame to frame (`--group-box-gap`); the content of a control panel that is a stack of groups |
| `ClassicySchemaForm` | `schema` * (a zod object), `values` *, `onChange(path, value)` *, `idPrefix` *, `path?` | the rows of a `ClassicyControlGroup layout="form"`, derived from a zod object: number → spinner, boolean → checkbox, enum → pop-up menu, string → text field (label above), a nested object → a titled group on a full-width row laying out its own fields; other types render nothing. A field's label is its `.describe()` text, else the humanized key (`speedSeconds` → "Speed seconds", `classicySchemaFieldLabel`); control ids are `<idPrefix>_<key>` for a top-level key and `<idPrefix>_<path…>.<key>` for a nested one, each segment with `%` and `.` percent-encoded so a key such as `a_b` can never take a nested field's id (`classicySchemaFieldId`); `unwrapClassicySchemaField(field)` peels `.optional()`/`.default()`/`.nullable()`/`.readonly()` and returns `{ schema, description }`, the outermost `.describe()` text winning, which is how the form reads a field's kind and label; `onChange` gets the field's full path. A number field reports its entry clamped to `.min()`/`.max()` (no `.min()`: 0, so a negative entry reports 0) and rounded for `.int()`; an empty or non-numeric entry reports nothing. Display gap (the shared spinner): an `.int()` field keeps showing the fraction typed, and an emptied field shows its minimum, until the next edit or a new value re-syncs it. No root of its own, so no `className`/`style`. The Screen Saver options and the Appearance Manager's Options tab use it |
| `ClassicyForm` | `onSubmitFunc?`, `layout? ("default"\|"dialog")`, children * | real `<form>`; always calls `preventDefault` (never navigates); make the confirming button `isDefault buttonType="submit"` so Enter submits |
| `ClassicyFormButtonRow` | `children` * | HIG dialog button row: right-aligned, `--button-gap`, group-gap above |
| `ClassicySeparator` | `orientation?`, `decorative?` (`role="presentation"`, no `aria-orientation`: a divider inside a list that may hold only its items, as a pop-up's listbox) | |
| `ClassicyPlacard` | `menuItems?`, `onSelect?(id)`, `onClick?`, `disabled?` | window-corner placard |
| `ClassicyImageWell` | `src?`, `onDrop?(files, e)`, `selected?`, `enabled?` | drag-and-drop image slot |
| `ClassicyProgressBar` | `value?`, `max? (100)`, `indeterminate?`, `autoSwitch?`, `chasingArrows?`, `label?` | barber-pole when indeterminate (its stripes slide by animating the registered `--slide-var`; Safari 16.2–16.3 and Firefox 113–127 have no `@property`: in Safari, which draws the stripes, the bar carries `classicyProgressSlideByScript`, its keyframes stopped, and sets the offset on its `<progress>` from a frame loop along the same path, the period read once when it starts, the `<progress>` marked `data-classicy-paint-only-style` meanwhile so the pattern-origin watcher and the scroll area skip its per-frame writes; Firefox draws no stripes, `::-webkit-progress-value` being the only part they are drawn on, so nothing runs there); with `autoSwitch` an indeterminate bar becomes determinate as soon as it has a `value`. The fill's look is the package's (the base sheet draws none): Platinum's determinate bar is Mac OS 8.5's Appearance progress bar pixel for pixel (`_ProgressBar.scss`; the 8.5 audit's F12, `resources/screenshots/mac-os-8.5/platinum-85-startup-progress.png`): a one-pixel well (#AAAAAA top and left, white bottom and right) around a black frame, a fill of ten one-pixel rows from theme-05 to theme-01 and back to theme-07 with a lit second column and per-row end shading, a black end line and a #555555/#888888 inner shadow, a #BBBBBB track with an #888888 top row and #DDDDDD bottom row and last column, on its own grid knob (`progressBar.pixel`), in Chromium and Firefox (`::-moz-progress-bar`); a taller bar keeps its top four and bottom five rows and stretches the highlight. The startup screen's bar is 8.5's 160 × 12 (`progressBar.startupWidth`, `startupHeight`), centered under "Starting Up…" (a centered label alone in its row has no side margin) |
| `ClassicyMeter` | `value` *, `min?/max? (0/100)`, `low?/high?/optimum?`, `segments?`, `showValue?`, `label?` | native `<meter>` zone semantics: the region holding `optimum` is optimal (theme accent), adjacent is suboptimal (`--color-alert`), two away is bad (`--color-error`); `meterZone()` exported |
| `ClassicyOutput` | `id` *, `value?` or children, `htmlFor?: string[]`, `variant? ("plain"\|"inset")`, `mono?`, `label?`, `disabled?` (dimmed) | real `<output>`; `inset` is the white beveled result well |
| `ClassicyKbd` | `shortcut?` (any `parseKeyboardShortcut` spelling) or children, `variant? ("inline"\|"keycaps")` | real `<kbd>` in canonical glyph order (⌃⌥⇧⌘ + key); each modifier is a `<span class="classicyKbdModifier" data-classicy-part="modifier-<name>">` holding its glyph (inside its own cap in `keycaps`), so the text is unchanged; menu items render their `keyboardShortcut` through it |
| `ClassicyTabs` | `tabs` * (`{title?, icon?, children}[]`), `size? ("small"\|"medium"\|"large")`, `stripPosition? ("top"\|"bottom")` | tab height and label type scale; small tabs suit dense panels. `stripPosition="bottom"` puts the strip under the panel (same DOM order; the stylesheet moves it with `order`, root class `classicyTabStripBottom`); the tabs' outline art still points up |
| `ClassicyTree` | `nodes` *, `direction?` (closed triangles' direction; default right), `selectionMode? ("none"\|"single"\|"multi")`, `selectedIds?`, `onSelectNode?`, `onActivateNode?`, `onToggleNode?` | hierarchical list; a `disabled` node's `leftIcon` is dimmed by the active package's `iconDimming.disabledItem` rule where it declares one (§8, "Icon dimming") |
| `ClassicyTable` | `columns` * (`{id, title, accessor, render?, sortable?, resizable?, width?, minWidth?, reorderable?, align?}[]`; `minWidth` bounds a resize, Mac OS 8.5's Date Modified stops at 83), `fillLastColumn? (false)` (the last column takes the rest of the list, `classicyTableFillLast`, the columns' boxes border-box; widening another narrows it down to its `minWidth`, then the list scrolls sideways; no resize handle at its edge; 8.5's list views), `reorderColumns? (false)` (a header but a `reorderable: false` one drags to another place: past 4 px it follows the pointer in `classicyTableColumnDragOutline`, fixed in the desktop, its sides drawn by the package, Platinum and System 7 as 1-px dotted lines that invert, its header `classicyTableColumnDragGhost`, the dragged header `dragging`, the container `classicyTableColumnDragging` under the browser's grabbing cursor; the release moves it unless the drop lands before a fixed column; Escape or a lost pointer stream leaves the order; the click ending a drag never sorts; `classicyTableColumnDropOrder` is the pure rule), `columnWidths?`, `columnOrder?` (a starting layout, re-applied when its values change), `onColumnLayoutChange?({ order, widths })` (after a resize or a move ends), and every cell's `render` context carries `width`, the column as drawn, `rows` *, `getRowId` *, `selectionMode? ("none"\|"single"\|"multi")`, `selected?: string[]`, `onSelectionChange?`, `onActivateRow?`, `defaultSort?`, `onSortChange?({ columnId, desc } \| undefined)` (after a header click changes the sort, never for the one it starts with; Find File's View menu follows it), `stickyHeader? (true)`, `rowClassName?`; tree rows: `getSubRows?`, `rowCanExpand?`, `expanded?: string[]`, `onToggleRow?`; handles: `selectionApiRef?` (`{ selectAll, select? }`; `select(ids)` selects exactly those rows in `"multi"` mode, as the file browser's selection rectangle does), `containerRef?` (the focusable list box, e.g. for a window's `initialFocusRef`); `scrollable? (true)` (`false`: the rows scroll in an ancestor, as the Finder's list view does in its window); `windowed? (false)` (draw only the rows its scroll area shows and ten either side, two `classicyTableSpacer` rows, `aria-hidden`, holding the others' height; every row one height, measured from the first drawn; the table gets `aria-rowcount` (header rows plus all rows), the header row `aria-rowindex="1"` and each body row its place after it, so the titles above the list (`headerPlacement="aboveList"`) count from the table's own header row; arrows, Home, End, type-select and Shift ranges reach rows not drawn, scrolling to them; a sort keeps the scroll position; with `scrollable` only; before it can measure, the first 60 rows; Find File's Items Found), `onRowsShown?(ids)` (with `windowed`: after a commit that changes them, the ids of the rows drawn, in the visual order, compared id by id; a table that is not windowed reports nothing), `headerPlacement? ("inList"\|"aboveList", "inList")` (`aboveList`: the column titles above the list's scrolling region, in its scroll area's head, its own or, with `scrollable={false}`, the scrolling ancestor's: a copy, `classicyTableDetachedHeader`, `aria-hidden`, taking the container's custom properties, its table and each column as wide as the list's, padded after by the head's room past the viewport so the two scroll as far sideways; the table's own header row stays for assistive technology, laid out with no height, `classicyTableHeaderHidden`; with no scroll area the titles stay in the list) | generic Platinum list view over `@tanstack/react-table` (a core dependency); semantic `<table>` + `aria-sort`; Shift/⌘ selection over the current sorted order; arrows/Home/End/Enter/type-select keyboard. A column resize whose pointer stream is lost (window `blur`, `pointercancel`, page hidden) ends where it is, keeping the width reached. `render(row, expansion)` receives `{ depth, canExpand, isExpanded, toggle, emitDrag? }` so a column can draw its own disclosure (this is how the Finder list view is built); `emitDrag("dragStart" \| "dragEnd", detail?)` reports a drag the cell starts to the Appearance Package from the table's root (§8, "Package hooks"; a `dragEnd` detail must carry `lost`, `ClassicyAppearanceDragEnd`, which the type enforces); always set by the table, optional in the type so a hand-built context still type-checks. The sorted column's body cells carry the part class `classicyTableCellSorted`, and the root publishes the sorted header's place from its left edge as `--classicy-table-sorted-start` and `--classicy-table-sorted-width` (px, both `0px` with nothing sorted; measured after each sort or column resize and as the table resizes), so a package can draw the sorted column below the last row too: Platinum draws it in `--color-system-02` in the Finder's list view only (`.classicyFileBrowserViewTableContainer`), cells and the empty list alike, as HIGOS8 Figs. 2-24 and 2-43 (Finder list views) do; generic tables keep one face |
| `ClassicyPager` | `page` *, `pageCount` *, `onPageChange` *, `pageClassName?` (extra class for the page-number cell) | Apple Guide page control |
| `ClassicySplitView` | `children` * (2–3 panes), `direction? ("horizontal"\|"vertical")`, `defaultSizes? (number[], pct, normalized)`, `minPaneSize? (48 px)`, `onResize?(sizes)`, `onResizeCommit?(sizes, { lost })` | resizable pane container; divider is draggable and keyboard-operable (ARIA separator, arrow keys). Max 3 panes — nest split views for grids. Uncontrolled after mount: persist via `onResizeCommit`, restore via `defaultSizes`. A drag whose pointer stream is lost (window `blur`, `pointercancel`, page hidden) ends where it is and commits, with `lost: true` (`ClassicyGestureEnd`; a release or key release passes `false`) |
| `ClassicyScrollArea` | `children`, `vertical?`/`horizontal? ("auto"\|"always"\|"never", "auto")`, `pairBars?` (either drawn → both), `scrollable? (true)` (`false` clips), `inactive?` (default: its window's), `lineStep? (16)`, `viewportRef?` (`Ref<HTMLElement>`: the area's `<div>`, or a `renderViewport` scroller), `viewportClassName?`, `viewportProps?`, `onScroll?`, `onOverflowChange?({ vertical, horizontal })` (whether the content overflows each axis by more than a pixel, once measured and on each change; `ClassicyWindow` decides its bars from it), `renderViewport?(viewport)` (a scroller of your own, e.g. a `<textarea>`), `head?` (content above the viewport and the vertical bar, the area's full width, scrolled sideways with the viewport: the part `classicyScrollAreaHead`, which the vertical bar starts under; the area also draws one while a descendant asks for it, as a list with `scrollable={false}` does to put its titles there), `onHeadChange?(present)` (whether the head is drawn, once and on each change, and `false` when the area unmounts while drawing one; `ClassicyWindow` marks its header `classicyWindowHeaderAboveHead` from it), and any `<div>` attribute for the root (forwarded `ref`) | a scrolling area with Classicy's own scroll bars, which an Appearance Package draws (parts and states in §4.0.1). The content scrolls natively in the viewport (wheel, keyboard, touch, selection and accessibility are the browser's), whose own bars are hidden (`scrollbar-width: none` and `::-webkit-scrollbar`); the bars are `aria-hidden` and never take focus. An arrow press scrolls a line and repeats while held; a track press pages toward the pointer, repeating until the thumb reaches it; dragging the thumb scrolls in proportion, as it goes, or on release when the package's `layout.scrollBar.thumbDrag` is `"onRelease"` (§8, "Layout declarations": the thumb stays put while a `scroll-drag-outline` part follows the pointer, snapping back over the thumb while the pointer is more than the theme's `--scroll-bar-snap-back`, else the bar's thickness, from the bar; Escape cancels it, and the keys and the wheel wait while it is held); a lost pointer stream ends any of them (an on-release drag scrolling nothing). Content changes (elements, text, and the `class`, `style` and `hidden` attributes) are measured once an animation frame. A root made focusable by its caller scrolls for Page Up/Down, Space, Home/End and the arrows its own `onKeyDown` leaves. Thumb length and position follow Chromium's rules (`computeClassicyScrollThumb`), and each bar sits on the device-pixel grid, so a package draws exactly what the browser drew. Bars are sized by `--window-scrollbar-size`; the thumb's minimum length is the package's `min-height` (vertical) or `min-width` (horizontal), and its maximum the package's `max-height` or `max-width` (the minimum winning, as in CSS; equal limits fix its length, as System 7's square scroll box does); only px lengths count, any other value leaving that limit unset. Windows, list boxes, tables, text editors, split-view panes, the Assistant, file dialogs and the color picker scroll in one |
| `ClassicySpinner` | see inputs | |
| `ClassicyIcon` | `appId` *, `name` *, `icon` *, `label?`, `labelPosition? (below)`, `size?` (px), `onClickFunc?(origin?)` (open: double-click, Enter or Space; passed the icon's zoom origin, its image's box and desktop, when it has one, §4.1 "Zoom rectangles"), `initialPosition?`, `holder?`, `invisible?`, `snapTo?`/`snapOrigin?`, `positionLocked?`, `dropFolderPath?`, `filePath?` (→ `data-classicy-file-path`), `onFileDrag?(target, point, outlineTopLeft, travel) → handled` (`travel`: how far the pointer went from the press), `fileDragParts?()` (the outline's parts, read at the press; default its own image and label), `moveBy?: { id, dx, dy }` (moves the icon by `dx`, `dy`, snapped, each time `id` changes; not at mount), `selected?`/`onSelectedChange?(selected)` (the container keeps the selection: the icon shows `selected` and reports the click, drag or open that would change it), `onSelectionGesture?({ type: "press" \| "click", shiftKey, metaKey })` (with `selected`: presses and clicks go to the container, which applies its own rules, and a click no longer toggles the icon itself; a contextual-menu press comes as a `press` with no modifiers, and the click ending a drag is not reported) | draggable icon (non-desktop surfaces). With `onFileDrag` it drags as a file (dotted outline, can leave its window); return `false` to have it reposition in place instead. `dropFolderPath` makes it a drop target. Alone, a click toggles its selection, except the click ending a drag (a press counts as a drag only past `CLASSICY_FILE_DRAG_THRESHOLD`, 4 px, the Finder drag's threshold, so an unsteady click still toggles; a click with `detail` 0, a keyboard's or a script's, always counts); after its own drag the icon stays selected (no `select { selected: false }`); a Control-press or right-press is the contextual-menu click: it selects the icon, never drags it, and a Control-press opens the menu where the browser does not (§7, "Selection rectangle"). The file browser's icon view keeps the selection for its icons (`selected`, `onSelectedChange`, `onSelectionGesture`) and drags a selection as one (`fileDragParts`, `moveBy`) |

### 4.5 Menus

| Component | Key props (\* = required) | Notes |
|---|---|---|
| `ClassicyMenu` | `name` *, `menuItems` *, `open?` (whether the list is shown; a submenu's item passes it; omitted, shown on mount), `onOpenItemChange?(itemId \| null)` (the id of the item whose menu opens, `null` when it closes; the menu bar draws an open title's own icon with it), `menuBar?` (the list is a menu bar, its items titles, as both menu bars pass: a dimmed title still pulls down its menu to show its dimmed items, HIGOS7 1995 p. 54; a dimmed item of any other list ignores clicks) | renders a menu list; items support submenus via `menuChildren`. `isSubmenu` is deprecated and ignored. A shown list taller than the screen below it is capped so that its border box, padding and border included, ends 4 px above the screen's bottom (the bottom of its bounds: what shows of its desktop, "Where menus open" below) (the cap is a `max-height`, so the list's padding and border, read from its computed style, come off the room; placed on every render, so it follows a host that moves the menu after it mounts, such as a contextual menu flipping up or a bevel button's pop-up; its full height is read from its last laid-out row while uncapped) and scrolls as Mac OS menus do (HIG7 p.78): `classicyMenuListScrolls` (its rows, dividers and balloon anchors keep their height, `flex-shrink: 0`, and a row is as tall as its content unless its package sizes it), no scroll bar, the pop-up menu's indicators (`menu-scroll-up`/`-down`) over its first and last rows, a row per repeat while the pointer rests on one. The cap keeps at least 64 px of rows; a cap that holds all of the rows is no cap. An item's submenu in such a list opens fixed beside the item (the scrolling list would clip it), and a scroll closes it. The list clips its own frame-shadow pseudo-elements, so while capped `ClassicyMenu` renders an `aria-hidden` sibling over the list's box, `.classicyMenuScrollShadow`, absolute in their wrapper (the list's containing block) at the list's offset from the wrapper's padding box, fractions kept, so it moves with the list; on it each package draws its frame's shadow as it draws the frame's own (Platinum's `platinum-menu-frame-shadow` mixin, gap included; System 7's two strips), its transparent border the frame's so its padding edge is the list's, and Platinum lays its inner bevel there too (`platinum-menu-frame-bevel()`, the frame's layers less its face), over the rows, which scroll over the list's padding. That is the bevel-on-sibling contract: a package whose frame has a bevel draws it on `.classicyMenuScrollShadow` (the only surface over the rows), not on the list, so a row scrolled over the list's padding never shows through it. New items with the same number of rows keep the cap and the scroll position; another number measures a capped list again and restores its scroll position, which is forgotten once the list fits. A submenu's wrapper is nudged onto the pixel grid (under half a pixel across): a `position: relative` wrapper by `left`, any other (absolute, or fixed beside its item) by equal and opposite margins, each added in a `calc()` to the value the wrapper carries (a host's `style`, a fixed wrapper's place), which the nudge never replaces; its natural place is read with each nudge put back to that value, and a menu nudges its own wrapper and then its open descendants' in tree order, so a parent moves before its submenu; the contextual menu, a bevel button's pop-up and a pop-up menu's list are placed on whole pixels, and a pop-up's placement measures its room from the rounded edge it is placed by (an aligned pop-up slid back above the screen's bottom margin rounds its top down, so a fractional height never carries it into the margin) |
| `ClassicyMenuProvider` | `children` *, `onClose?`, `startActive?`, `idleTimeoutMs? (15000)` | menu interaction state; an open menu closes after `idleTimeoutMs` of inactivity (`0` disables the timeout) |
| `ClassicyContextualMenuTarget` | `menuItems` *, `children` | attach a right-click menu to any element |
| `ClassicyContextualMenu` | `name` *, `position` *, `menuItems` *, `onClose?`, `flipLeftTo?` | low-level; usually not used directly. Placed as below ("Where menus open"), inside what shows of its desktop: at `position` where it fits, else flipped left with its right side at `flipLeftTo` (default `position[0]`, the point; a menu bar extension passes its item's right side) and up when it would pass the bottom, then pinned |
| `useClassicyContextualMenu()` | → `{ showContextMenu(items, [x, y]), hideContextMenu() }` | imperative API |
| `ClassicyDesktopMenuBar` | `className?`, `style?`, `placement? ("screen"\|"window")` | rendered by `ClassicyDesktop`; reads its menus from the store. `placement` defaults to the active package's `layout.menuBar.placement`; `"window"` renders nothing (the bar still runs the keyboard-equivalent dispatcher). The prop affects only this bar: windows draw a `ClassicyWindowMenuBar` when the package layout says `window`, whatever the prop says. So `placement="window"` under Platinum leaves no menus on screen (keyboard equivalents still fire), and `placement="screen"` under a window-placement package draws the screen bar and every window's bar (§8, "Layout declarations") |
| `ClassicyWindowMenuBar` | `appId` *, `windowId` *, `menuItems` *, `className?`, `style?` | a window's own menu bar, rendered by `ClassicyWindow` under its title bar when the package layout's placement is `"window"`; usually not used directly. Root carries `data-classicy-part="window-menu-bar"`; the window root carries `classicyWindowWithMenuBar` while it draws one |
| `useClassicyMenuCloseOnOutsideMouseDown(ref)` | `ref` * (`RefObject<HTMLElement \| null>`) | call inside a `ClassicyMenuProvider`: while its menu bar is active (a title was clicked open), a mouse-down outside `ref`'s element closes the provider's menus. Both menu bars use it; a null ref closes nothing |
| `ClassicyMenuBarExtension` | `id` *, `order?`, `icon?`, `title?`, `menuItems?`, `onClick?` | add a right-side menu bar item (like the clock). Its menu hangs from the item's left side, or, where that would pass the desktop's right edge, with its right side under the item's right side, as a title's pull-down does ("Where menus open") |

**The bar under a modal** (`ClassicyModalMenus.ts`; Mac OS 8.1 observed on
Infinite Mac, HIGOS7 1995 pp. 54, 187-192, Figures 6-11 and 6-15). While a
modal window or alert is up (`classicyModalWindowOf`: the most recently
focused open modal window of an open, shown app, whose scrim blocks the
desktop) every title stays in the bar.

- **Whose menus.** `Desktop.appMenuAppId` (session-only) names the app whose
  menus `Desktop.appMenu` holds; every writer sets it (`focusWindow`,
  `ClassicyWindowMenu`, whose `app: { id }` the window, `ClassicyApp` and
  HyperCard send, the front app when absent, and `ClassicyDesktopFocus`'s
  desktop menu, the Finder's). A modal that publishes no menus of its own
  leaves the bar alone when it holds the front app's menus; otherwise the
  bar takes the front app's most recent open non-modal window's menus, else
  none, and then the app's `windowlessMenu` (published while the app has no
  open document window: a dialog, alert or palette does not count) or, for
  the Finder, the desktop's menu (`ClassicyDesktop` publishes it while the
  Finder has no open non-modal window). So an app launched straight into a
  menuless alert shows its own menus or none, never the previous app's, and
  the Keyboard Shortcuts topic keeps listing the front app's equivalents. A
  modal or extension window whose `appMenu` is empty never publishes it.
- **What is dimmed** (`useClassicyModalMenuState`; the modal's kind travels
  in its record, `fixedModal`, sent with its `ClassicyWindowOpen`, and
  whether it holds an editable text field is recorded by its window in a
  layout effect before that, `ClassicyModalWindowTraits.internal.ts`, so no
  render shows the wrong kind): the app's own menus, every title and item,
  except that with an editable text field in the modal the Edit menu keeps
  its title and its Cut, Copy and Paste (by `⌘X`/`⌘C`/`⌘V` or title) as the
  app set them (8.1's Stickies under its Standard File box: only those
  three); under a **fixed** modal (an alert, or `movable={false}`) also the
  Apple menu and the Application menu, all of them, the Help menu's items
  but Show/Hide Balloons, its title staying (8.1's Empty Trash alert: About
  Help dimmed), and every menu-bar extension (`ClassicyMenuBarExtension`:
  `disabled`, its button disabled, an open menu closed); under a **movable**
  modal only the Apple menu's About item beside the app's own menus (8.1's
  View Options: About This Computer dimmed, the Application and Help menus as
  they were; extensions stay, as the system's Keyboard menu does, p. 187);
  under a **movable alert box** (Mac OS 8.5's Finder alerts, which
  Platinum's `finderAlerts: "finderMovable"` draws; the window's modal trait
  `alert`, recorded from its `classicyAlertMovableWindow` class) the Apple
  menu, all of it, and Help's items but the balloon toggle, as under a fixed
  modal, but the Application menu and the extensions stay enabled, as under
  a movable one (8.5 observed under Page Setup's "no printer" alert: Hide
  Finder and Hide Others enabled, Help Center and Mac OS Help dimmed).
  The clock stays live under both, a click showing the date, as 8.1's does
  under its alert and its View Options; its double-click, Classicy's own
  way to the Date & Time control panel, does nothing under a fixed modal,
  where the Apple menu holding the control panels is dimmed. A dimmed item's
  image or icon (the Apple menu's art, the Application menu's icon, an
  extension's icon, their items') is drawn dimmed (`imageDimmed`: the
  package's `iconDimming.hiddenApp` rule, which is the transform 8.1 applies
  to them; else each package's stylesheet fallback, Platinum's opacity,
  System 7's 1-bit checker). A dimmed title still pulls down (`ClassicyMenu`
  `menuBar`). A dimmed item's keyboard equivalent runs nothing, and the
  dispatcher consumes every claimed chord (`preventDefault`), dimmed or not,
  so the browser's own binding for the keys never runs (8.1's ⌘N did
  nothing under an alert), except a dimmed item's chord that is text
  editing (`isClassicyTextEditingKeyEvent`, `Keyboard/ClassicyTextEditingKey.internal.ts`:
  in an editable text field, Backspace, Delete, an arrow, Home, End or a
  page key with any modifier, Select All, Undo, Redo, Cut, Copy or Paste's
  letter with Control or Command, or on a Mac a Control letter of the text
  system's bindings, Apple's "Mac keyboard shortcuts"), which the field
  keeps: Ctrl+Backspace still deletes a word while the Finder's Move To
  Trash (⌃⌫) is dimmed. When the modal goes, the bar is as it was.
- **Keyboard** (`ClassicyModalMenuFocus.internal.ts`). The keyboard stays
  the modal's, as Mac OS 8.1's menus never take it from a dialog (observed:
  the Finder's Page Setup alert, a dimmed File pulled down and let go,
  Return answers the alert; with the menu down, Return and Escape do
  nothing and the menu stays down). While a modal is up a mouse-down on
  either bar (`useClassicyPressKeepsModalFocus`, on the screen bar's `nav`,
  a window bar's root and the floating layer, a native listener so a
  menu-bar extension's portal is covered) has its default prevented, so
  the browser's focus never leaves the modal while the press still opens a
  menu, chooses an item, pages or drags a guide (its click and handlers
  run); while a bar's menu is down over a modal
  (`useClassicyMenuHoldsKeysOverModal`, the bar's `menuBarActive`) a key
  without Control, Option or Command does nothing (`window`, capture
  phase). Keyboard users reach the bar's enabled items by their keyboard
  equivalents, as on Mac OS. With no modal up a title takes the focus as
  before.
- **Stacking.** While a modal is up the screen bar carries
  `classicyDesktopMenuBarOverModal` (its menu wrapper, the bar's stacking
  box, at z-index 99999 instead of the menus' 5000), over every modal band,
  so its titles pull down over an alert as on Mac OS; Apple Guide's
  floating layer rises to 99998 (`CLASSICY_FLOATING_LAYER_OVER_MODAL_Z_INDEX`)
  under any modal, movable or fixed, as 8.1 draws a guide's windows over a
  movable dialog and over an alert and lets the user drag them there; the
  alert band (`classicyWindowRed`) is 99997 and its scrim 99996, and the
  system alerts' empty `classicyDesktopDialogOverlay` takes no pointer. A
  topic opens as 8.1 opens one, small in the lower-left corner of the
  desktop, and an alert near its top (the alert position, or the Finder's
  own place for its alerts), so a guide floating over an alert does not
  hide it at 640×480 or larger. Help's guide items stay
  dimmed under a fixed modal (8.1 dims About Help under its alert), so
  there only a topic already open rises; under a movable one Help ▸
  Keyboard Shortcuts… opens a topic over the dialog. Balloons and the
  startup screen (100000) and the screen saver (100001) stay above.
- **Window placement.** A window's own bar (`ClassicyWindowMenuBar`) dims
  the same way, whichever application owns the window
  (`classicyAppMenusUnderModal`), but it sits in its window (a modal draws
  none), under the modal's scrim, so its titles cannot be pressed while a
  modal is up (one a host draws elsewhere keeps the keyboard the modal's,
  as the screen bar does), as no window behind a modal
  takes a click on Mac OS ("If the user clicks any other window …, the
  system beeps", HIGOS7 p. 188). Mac OS 8.1 and System 7.5 draw one bar at
  the top of the screen, which both shipped packages use
  (`menuBar.placement: "screen"`); window placement is Classicy's own.

Exported from `ClassicyModalMenus.ts` (all store-free but the hook):
`classicyModalWindowOf(applications)` → `ClassicyModalWindow` (`{ appId,
windowId, fixed }`) or `undefined`; `useClassicyModalMenuState()` →
`ClassicyModalMenuState` (`{ fixed, alert?, editsText }`) or `undefined`;
`dimClassicyMenuItems(items)` (every item at every depth `disabled`, an
image or icon `imageDimmed`, dividers kept); and the four menus under a
modal, each `(menu, state)`: `classicyAppMenusUnderModal` (an
application's own menus: all dimmed but Edit's clipboard commands with a
text field; the screen bar passes the front app's, and under window
placement each window's own bar its window's, whichever app owns it), `classicyAppleMenuUnderModal` (all dimmed when fixed or a movable alert,
else only its About), `classicyAppSwitcherMenuUnderModal` (the Application
menu: dimmed when fixed) and `classicyHelpMenuUnderModal` (its items but the
balloon toggle dimmed when fixed or a movable alert). A host drawing a bar of its own composes them as
`ClassicyDesktopMenuBar` does.

**A narrow screen** (Mac OS 8.5, W19; `useClassicyMenuBarFit`,
`Desktop/MenuBar/useClassicyMenuBarFit.internal.ts`). The screen bar's
titles never wrap or shrink, so the bar stays one row, and when they
would pass its right end its `<nav>` carries the loosest
`data-classicy-menu-bar-fit` at which they fit, measured again whenever
the bar or a title changes size or its titles change: `full`; `icon`, the
Application menu's title its icon alone (8.5 observed: Graphing Calculator
at 512 × 384, its titles where the Finder draws them,
`platinum-85-menu-bar-crowded-512x384.png`); `condensed`, the application's
and Help's titles a pixel closer per glyph (QuickDraw's condense style);
`truncated`, the application's long titles cut short with an ellipsis
(Technote 1142: "The menu bar is now drawn in condensed-style text, and
long menu titles are truncated if the screen is too narrow"; no stock 8.5
application crowded a 512-pixel bar that far, so these two follow its
words). A `ClassicyMenuItem` with `titleWidthSamples` keeps its title in
its sizer even when it is the only sample, so the stylesheet can drop the
name and keep the icon.

**Where menus open** (System 7.5's Menu Manager, measured: its Help menu at
the bar's right end, `*-menu-help-and-selected-icon.png`, and its
Application menu, `*-755-appmenu-open.png`; Mac OS 8.1's Application menu
agrees). Every package, no declaration needed:

- The bounds a menu keeps to, on both axes, are what shows of its desktop:
  the desktop's box (`.classicyDesktop`, the nearest around it) where it
  overlaps the viewport. A desktop embedded in a page ends inside the
  viewport; one wider or taller than the window (a host that fixes its
  size, a scrolled page) is cut to it. With no desktop, one not laid out or
  one wholly off screen, the viewport. A menu is measured as painted: its
  list's border box with its outer `box-shadow` and any absolutely placed
  `::before`/`::after` (every package's frame shadow), and a scrolling
  list's `.classicyMenuScrollShadow`.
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
- Every pull-down (screen or window bar) and every submenu is as wide as
  its widest item too (`width: max-content` on `.classicySubMenu` and
  `.classicyContextSubMenu`), as Mac OS sizes a menu: an absolute list with
  no width of its own shrank to the room its title's wrapper left it (CSS
  2.1 §10.3.7), so a long item wrapped, in the Application menu under a
  short front application's name ("Date and Time Manager") and in the Apple
  menu on a 640-pixel desktop, which held it only at its `min-width`. The
  Apple menu and its submenus have no `min-width` of their own (it was a
  fifth of the viewport, wider than their items on a wide screen). The
  Application menu hangs left of its title's right side (`left: auto`).
  No item wraps; the placement above keeps the wider menu inside the
  bounds.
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

`node bin/check-menus-on-desktop.ts --port <n> [--browser chromium|firefox]
[--embed WxH+L+T] [storyId ...]` opens, in a served static Storybook's
stories (by default System 7 and Platinum stories with menu bars, submenus,
a scrolling pull-down, pop-ups, a combo box, bevel pop-ups and contextual
menus), every first-level menu-bar menu and its first submenu, its first
pop-up menu, combo box and pop-up bevel button moved to the desktop's
bottom-right corner, and the contextual menu at that corner, and fails when
one passes its bounds on either axis, or when an item of a pull-down, a
submenu or a contextual menu runs onto a second line. In a desktop story
it then opens Date and Time Manager and Calculator from the Apple menu,
where it lists them, and every menu-bar menu again, so the Application
menu holds a long name under a short front application's. `--embed` puts the desktop in a W x H box at
(L, T) of the viewport, as a host page embeds it.

`node bin/check-list-view-marquee.ts --port <n> [--browser chromium|firefox]`
drags a selection rectangle in the `FileBrowser` list-view story, under
Platinum and System 7, from below the last row and from beside a name, and
fails unless the rectangle draws and every row it crosses is selected (a
press below the rows lands on the list's own box in a browser; jsdom lays
nothing out). Firefox needs a Playwright that has it (`$PARITY_PLAYWRIGHT`).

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
`CLASSICY_MODIFIER_ORDER`; every helper and `ClassicyKbd` reads it.

### 4.6 Alerts & dialogs

| Component | Key props (\* = required) | Notes |
|---|---|---|
| `ClassicyAlert` | `label` *, `alertType? ("note"\|"caution"\|"stop")`, `title?`, `message?`, `buttons?` (max 4, `{id, label, role?, onClick?, disabled?}`), `defaultButtonId?`, `movable?`, `dialogBox?`, `position? ("alert"\|"finderAlert")`, `playSound? (true)`, `onClose?`, `id?`, `appId? ("ClassicyAlert")` | modal alert window, opened at the alert position, movable or not (its structure centered across on a whole pixel, a fifth of the free height under the menu bar as drawn above it: HIGOS7 p. 150; Mac OS 8.1's Stickies alert at (136, 86) on 640×480 and (328, 143) on 1024×768), as the Notification Manager's and every fixed modal are. `position="finderAlert"` marks one of the Finder's own alerts, which open where the active package's Finder opens them (`layout.window.finderAlerts`, §8): under Platinum where the 8.1 Finder does (`initialPosition`'s `"finderAlert"`: its 104 px box at y 87, 123 and 159 on 640×480, 832×624 and 1024×768, which is not the alert position, nor is the Printing Manager's "no printer" alert, at the same place), under System 7 or a package that says nothing at the alert position (System 7.5.3's Finder alert, 114 px tall, sits at y 89 on 640×480, the alert position); the alerts Classicy's Finder owns ask for it: Empty Trash, Reset PRAM, the saved-settings choice and a `Desktop.errorDialog` marked `finder: true` (the Finder's refusals and alias alerts; any other, an application's or a host's `ClassicyDesktopShowErrorDialog`, opens at the alert position). It plays the alert sound when it opens, unless `playSound` is `false` (a notification's alert, §4.11). A `movable` alert is a movable alert box: Platinum draws red highlights on its title bar for every `alertType` (HIGOS8 p.61, Figure 3-4), Mac OS 8.5's bar (the Finder's Empty Trash alert, `platinum-85-finder-empty-trash-alert-640x480.png`): `window.titleBarHeight` rows and the line under it (20 and 1), the face #FFCCCC in a white and #FF9999 one-pixel bevel, six crisp pairs of a white row and an #FF6666 row a column right of it, three rows down and four columns in from each side (`_Alert.scss`; `alert85.css.test.ts`), and the red frame of HIGOS8 Figures 3-4, 3-6 and 3-8 around its contents (a light red and dark red ring inside the black border, a white and gray ring inside that); a fixed alert (the default) has no title bar and the same two rings inside its black border (Figure 3-5, as Mac OS 8.1's Finder alerts draw it). The colors are Figures 3-6 and 3-8's, which the PDF prints in the screen's palette and Mac OS 8.1 draws: the light red #FF9999 and the dark red #FF6666 the error token mixed with white 60% and 40%, the inner shadow #999999 `--color-system-04` mixed with black 10%, the title bar's face #FFCCCC the error token with white 80%; each ring is `--window-border-size` wide (story 0236-2f8). The look is the package's, so System 7 (whose HIG has no movable alert box) draws a movable modal dialog's title bar. `dialogBox` (with `movable`) draws it in a movable modal dialog box's frame instead, the plain title bar (HIGOS8 p.59), for an alert the Mac put in a dialog box (Mac OS 8.1's SimpleText "Save changes…"). A `role: "help"` button renders as `ClassicyHelpButton`, far left. `defaultButtonId` picks the default (Return) button, overriding `role: "default"`; for a caution about losing data, make it the Cancel button's id. `defaultButtonId={null}`: no default at all, for a choice whose answers may each lose data (HIG7 p.206): no ring, Return and Enter do nothing, and the alert itself (`tabIndex={-1}`, no outline) takes the focus on open, never a button, so a keystroke meant for a field answers nothing; Tab and Shift-Tab still cycle its buttons. The `alertdialog` is named by its `label` (`aria-labelledby`) and described by its `message` (`aria-describedby`, absent without one), so a screen reader reads the whole question. `id` is the window id, needed when two alerts can be open at once |
| `ClassicyInputDialog` | `onConfirm(value)` *, `onCancel?`, `id? ("inputDialog")`, `appId?`, `title?`, `prompt?` (text or rich content: a `ClassicyControlLabel` naming the field), `initialValue?`, `placeholder?`, `inputType? ("text")`, `confirmLabel? ("OK")`, `cancelLabel? ("Cancel")`, `validate?(value) → boolean`, `icon?`, `initialPosition?` (`ClassicyWindow`'s; default centered), `initialSize?` (default sized by its content), `minimumSize?` (`ClassicyWindow`'s; default its 300 across: a Navigation Services dialog's New Folder passes its 251 × 124 so it holds that size) | movable-modal one-field prompt (HIGOS8 p.59), the "New Folder"/"Rename" shape; use it instead of `window.prompt()`. Field focused with its text selected; Return confirms, Escape/⌘-period cancels; the default button dims while `validate` fails (default: non-empty after trimming). Mount to show, unmount from the callbacks to dismiss; must sit inside a `ClassicyApp` |
| `ClassicyKeyboardEquivalentField` | `id` *, `onChange(shortcut)` *, `value?`, `label? ("Current keyboard equivalent")`, `buttonLabel?`, `appId?`, `inUse?` (`{shortcut, name}[]`), `requireCommandKey? (true)`, `validate?(shortcut) → string\|null`, `prompt?`, `description?`, `onHelp?`, `disabled?` | user-definable keyboard equivalent (HIGOS8 pp.120–122): group box showing the equivalent spelled out (`⌃ + ⌘ + S`) and a button opening `ClassicyKeyboardEquivalentDialog`, which captures the next combination. A combination without ⌘ (or a function key), or one in `inUse`, is refused with an alert naming the owner. Pass your app's `appId`. Emits the menu-item form (`"⌃⌘S"`) |
| `ClassicyKeyboardEquivalentDialog` | `onConfirm(shortcut)` *, `onCancel?`, `initialValue?`, plus the field's rule/text props | the capture dialog on its own |
| `ClassicyFileOpenDialog` | `id` *, `appId` *, `open` *, `volumes` *, `onOpenFunc(selections)` *, `selectionMode?`, `fileTypeFilters?`, `onCancelFunc?`, `message?`, `onHelpFunc?`, `title? ("Open", or "Open: <app>" under Navigation Services)` | Under a package whose `layout.fileDialog.kind` is `"navigation"` (Platinum) it is Mac OS 8.5's Navigation Services dialog instead (§8, "Layout declarations", `fileDialog.kind`). Otherwise it always renders System 7.5's Standard File parts (`*-755-dialog-standardfile-layout.png`): the volume's small icon and name (`classicyFileOpenDialogVolume`), Eject (`classicyFileOpenDialogEject`, always dimmed), Desktop (`classicyFileOpenDialogDesktop`: goes to the volume with id `"desktop"`, `desktopVolume(fs)`'s; dimmed without one or on it) and a line (`<hr class="classicyFileOpenDialogDivider">`), before the actions. The base sheet hides all four, so a package shows them (System 7 does). The box is a movable modal unless the package's `layout.fileDialog.frame` is `"fixed"` (§8, "Layout declarations"); in either frame it opens where Mac OS 8.1 and System 7.5.3 open the Standard File box (`initialPosition` `["center", "standardFile"]`: centered across, the menu bar's height and a fifth of the screen's height beside the box above it), and a movable one can be dragged away; its size is the theme's optional `fileDialog.width` x `height` knobs, else 440 x 400; a save box's body also carries `classicyFileDialogSaveBody`. A closed `ClassicyPopUpMenu` draws its selected option's `icon` as the part `classicyPopUpMenuValueIcon`, which the base sheet hides (System 7 shows it) |
| `ClassicyFileSaveDialog` | `id` *, `appId` *, `open` *, `volumes` *, `formats` *, `onSaveFunc(saved)` *, `defaultFileName?`, `onErrorFunc?`, `onCancelFunc?`, `message?`, `onHelpFunc?`, `title? ("Save", or "Save: <app>" under Navigation Services)` | `message` is Navigation Services' line of instructions under the Name row (Sherlock's "Save these search criteria"), drawn only in that dialog; `onHelpFunc` makes its Help button live (dimmed without it). Each entry may carry `modified` (a `Date`, ISO string or epoch ms) for its Date Modified column; `desktopVolume`/`fileSystemVolume` fill it from `_modifiedOn`, else `_createdOn`. New Folder fills in "untitled folder", selected (Mac OS 8.1 and 8.5) |
| `ClassicyColorPickerDialog` | `id` *, `open` *, `initialColor?`, `onSelectFunc?(color: number)`, `onCancelFunc?`, `crayons?` | |
| `ClassicyColorPicker` | `id` *, `value?`/`defaultValue?` (int color), `onChangeFunc?(color)`, `labelTitle?` | swatch control that opens the dialog |
| `ClassicyAboutWindow` | `appId` *, `appName` *, `appIcon` *, `hideFunc` *, `appMenu?` (`ClassicyMenuItem[]`, the menu bar while it is focused) | standard About box. `appName`/`appIcon` are the app's own; the heading and icon show the package's display identity for `appId` (§8, "App display overrides"), while its analytics keep `appName` |
| `ClassicyAssistant` | `pages` * (`{title, content, buttons?, canAdvance?, labelIcon?, accessoryIcon?, accessoryIconSize? ("sm"\|"md"\|"lg")}[]`), `buttons?`, `page?`/`onPageChange?`, `initialPage? (0)` | setup-assistant flow. `page` makes it controlled; `initialPage` is the zero-based starting page when uncontrolled. Per page, `labelIcon` is a small icon left of the title and `accessoryIcon` a decorative icon at the right of the header (default size `"sm"`; `"lg"` overflows the header) |

Keyboard-equivalent helpers: `checkKeyboardEquivalent(shortcut, {inUse,
requireCommandKey, current, validate})` (the HIG rules, `null` = OK),
`keyboardEquivalentsInUse(menuItems)` (collect an app's menu shortcuts for
`inUse`), `spellKeyboardEquivalent`, and `keyboardShortcutFromEvent(e)`
(record a keydown as `"⌃⌘S"`; Ctrl records as ⌘ off a Mac).

File dialog volumes: build with `desktopVolume(fs)` or
`fileSystemVolume(fs, drive)` (both exported), or implement
`ClassicyFileDialogVolume { id, label, icon?, list(path), write?(), mkDir?() }`.

Color sub-pickers are individually exported (`ClassicyColorPickerRGB`, `HSV`,
`HLS`, `CMYK`, `Crayon`, `ClassicyColorWheel`) along with conversion utils
(`intToRgb`, `rgbToHsv`, …) and the `MAC_OS_8_CRAYONS` palette. Colors are
plain integers (`0xRRGGBB`).

### 4.7 Desktop & shell

| Component | Key props (\* = required) | Notes |
|---|---|---|
| `Classicy` | every `ClassicyAppManagerProvider` prop (§1) and every `ClassicyDesktop` prop (next row) | `ClassicyAppManagerProvider` around `ClassicyDesktop`, in one tag; `className`/`style` reach `#classicyDesktop` (§1, "Classicy") |
| `ClassicyDesktop` | `children?`, `startupScreen? (true)`, `startupDuration? (4000)`, `startupLogo?`, `startupWordmark?`, `bootScreen?` (`ReactNode`), `preBootScreen?((powerOn) => ReactNode)`, `controlStrip?` (`ClassicyControlStripProps \| false`), `themeLinks? (false)`, `windowDragFeedback?` (`"outline" \| "live"`; the package's) | the desktop surface; mounts the menu bar, the contextual menu provider, the Control Strip and a `ClassicyCrashScreen`. `themeLinks` opens the theme link in the page's address after asking, and offers Copy Theme Link (§8 "Theme links"); `startupLogo`/`startupWordmark` replace the startup screen's art; `bootScreen` replaces the whole splash (pair it with `hasShownStartupScreenThisSession` / `markStartupScreenShownThisSession` to show it once per session, and call `useClassicyBootScreenActive(visible)` from it so the desktop holds a theme link's alerts and the Notification Manager's requests until it ends); `controlStrip={false}` hides the strip; `windowDragFeedback` chooses every window's move and resize feedback whatever the package declares (§4.1, "Dragging, the desktop's box and the keyboard") |
| `ClassicyDesktopIcon` | `appId` *, `appName` *, `icon` *, `kind? ("icon")`, `label?`, `event?`/`eventData?`, `onClickFunc?`, `noLaunch?`, `contextMenu?`, `balloonHelp?`, `filePath?`, `onMoveFilePaths?`, `onOpenFilePath?(path, origin?)` | usually created for you by `ClassicyApp`. With `filePath` (icon records carry it, `ClassicyDesktopIconAdd { filePath }`): drive/`directory`/`trash` icons are drop targets; other kinds drag as files — let go on the desktop they move, on a folder `onMoveFilePaths(paths, destination)` moves the selection's items. `ClassicyDesktop` wires both callbacks. A Control-press or right-press is the contextual-menu click (§7, "Selection rectangle"): it selects an unselected icon alone and keeps a selection the icon is in (the selection is kept; what a `contextMenu` item acts on is its handler's: Finder's drive menu acts on its one drive), never drags, and a Control-press opens the menu where the browser does not; the click ending a file drag is no click, so a dragged selection stays selected. For `kind: "app_shortcut"` only, the label, image, alt text and mask show the active package's display name and icon for `appId` (other kinds, Finder's drives among them, share `Finder.app` and keep their own); a non-empty `label` still wins. The balloon is resolved at render: `balloonHelp` as given (untitled, it is titled with the shown name, for every kind), else, for an app shortcut, the package's `apps[appId].description` or the manifest `description`, else the kind's stock copy. Opening a drive's, the Trash's or a folder's icon whose Finder window is not open zooms that window out of the icon, and opening an icon that starts its application zooms to the desktop, when the active package opts in (§4.1, "Zoom rectangles"). Open and analytics payloads carry `appName`/`icon` |
| `ClassicyCrashScreen` | `children?` | error boundary → Sad Mac screen. `ClassicyDesktop` already wraps itself in one, so don't add another around it; use it only for a shell you build without `ClassicyDesktop` |
| `ClassicyBoot` / `ClassicyBootSequence` / `ClassicyStartupScreen` | see source | boot parade; normally managed by `ClassicyDesktop` |
| `ClassicyDesktopMenuWidgetTime` | none | stock menu bar clock widget; the menu bar shows only Time. A click toggles the time and the date, a double-click opens the Date and Time Manager. Its readout is a `<button>` inside the clock's `<li>`, the bar's one Tab stop: Enter or Space toggles (WCAG 2.1.1, over Mac OS 8.1, whose bar had no keyboard path), its name says what it toggles ("Clock: show the date" or "… the time") and `aria-description` is what it shows, to the minute; a pointer press takes no keyboard focus. The base sheet takes the button's native chrome away; a package may draw its `:focus-visible` ring, which both shipped packages draw beside the readout's box (an `::after`, the box being the text), never over the ink: within the item's side paddings under Platinum (2 px out, inside its 7.5 and 6 px paddings), and under System 7 one pixel of face out (3 px), its end past the item's 1 px end padding, over the Help title's leading face |
| `ClassicyDesktopMenuWidgetSound` | `hide?` | **deprecated** — menu-bar mute toggle, no longer mounted. Use the Control Strip's built-in Sound module (`classicy-sound`, registered by `ClassicySoundManagerProvider`). Still exported; logs a one-time `classicyLog` warning in dev builds when mounted. It no longer floats right: the menu bar places its clusters by flex `order`, so mounted in a container that is not a flex row it floats left |
| `ClassicyControlStrip` | `disabledModules?` (module ids), `defaultCollapsed?`, `defaultWidth?`, `className?` | Mac OS 8 Control Strip (HIGOS8 p.125, Figure 6-15): floating strip at the desktop's lower left — collapse box, scroll arrows, modules, draggable tab; widths snap to whole modules. Control-dragging the collapse box moves it up or down and docks it to the left or right edge (the pointer's half of the desktop; mirrored when docked right), stored as `edge`/`bottom` via `ClassicyDesktopControlStripSetPosition {edge: "left"\|"right", bottom}` (px above the desktop's bottom; `computeClassicyControlStripPosition` is the pure placement). `ClassicyDesktop` mounts it (`controlStrip` prop: its props, or `false` to hide). Shows every registered module (below) not in `disabledModules` and not hidden by the user. Collapsed state, width, user-hidden ids and user order persist in `System.Manager.Desktop.controlStrip` (`ClassicyDesktopControlStripSetVisible {visible}`, `…SetCollapsed {collapsed}`, `…SetWidth {width\|null}`, `…SetModuleHidden {moduleId, hidden}`, `…SetModuleOrder {moduleOrder}`); the defaults apply until the user changes them. Its contextual menu: Hide Control Strip, Open Control Strip Control Panel |
| `registerClassicyControlStripModule(def)` | `id` *, `label` *, `icon` * (string or hook), `appId?`, `order? (100)`, `menuItems?` (array or hook), `content?` (component), `fileIcon?` (its file's 32 px icon; default the core's generic module file icon; a core icon URL, `ClassicyIcons.*`, draws as the active package's, though it misses a later re-registration of its key, §5) | adds a module; call at module scope. Live (`useSyncExternalStore`). Same `appId` re-registering replaces; another `appId` is ignored with a warning. With `appId`, shown only while that `ClassicyApp` is mounted (`useClassicyMountedApps`). Each module also appears as a file in `System Folder:Control Strip Modules`. A module with `appId` is shown by that app's display name when the active package renames the app (`classicyControlStripModuleLabel(module, overrides)`: the button's `aria-label`, the Control Strip control panel and the module's file name), else by its `label`. Also `unregisterClassicyControlStripModule(id)`, `getClassicyControlStripModule(id)`, `listClassicyControlStripModules()`, `arrangeClassicyControlStripModules(registrations, {disabledModules?, moduleOrder?, mountedApps})`, `classicyControlStripOpenControlPanelItem(dispatch, panelName, app)` (HIG p.125 "Open … Control Panel"). Built-in ids: `CLASSICY_CONTROL_STRIP_MODULE_IDS` (`sound` → `classicy-sound`, order 10; `screenSaver` → `classicy-screen-saver`, order 20, owned by `ScreenSaver.app`; `appearance` → `classicy-appearance`, order 30, owned by `AppearanceManager.app`: the active package's themes, checked, and the installed packages when there are two or more) |
| `ClassicyControlStripManager` | none | the Control Strip control panel (`ControlStripManager.app`, in `ClassicyControlPanels`): show/hide the strip; show/hide and reorder each module the host has not disabled. Its contents are on the window's document face, white under both packages, as Mac OS 8.5's Control Strip 2.0 draws them (8.1's was #EEEEEE; `resources/screenshots/mac-os-8.5/platinum-85-control-strip-panel.png`) |
| `ClassicyPopUpSlider` | `value` *, `onChange(value)` *, `ariaLabel` *, `min? (0)`, `max? (100)`, `step? (1)`, `disabled?` | HIGOS8 Figure 2-16's vertical slider (17 × 73) for a bevel button's `popupContent`; drag/click, arrows, Page Up/Down, Home/End |
| `ClassicyPixelArt` | `rows` (`string[]` of palette tokens, `.` transparent) **or** `art` (a `ClassicySystemArtKey` holding pixel art, read from the active package at render time), `className?`, `style?` | themed, pixel-exact inline-SVG art (tokens `K W 1–7 b c d m n` map to theme colors). `useClassicyPixelArtRows(key)` returns a key's rows; a package registers rows as system art with `encodeClassicyPixelArtRows(rows)` (a `data:text/x-classicy-pixel-art,…` source, `CLASSICY_PIXEL_ART_MIME`), and `decodeClassicyPixelArtRows(src)` reads one back outside React |

Desktop icon `kind` values (sort order): `drive`, `directory`, `app_shortcut`,
`shortcut`, `trash`, `file`, `icon`. Kinds `app_shortcut` and `shortcut` get
the Mac OS 8 alias arrow badge + italic label (`isAliasKind(kind)` predicate is
exported). Trash and drive icons carry stock balloon help automatically
(`defaultBalloonForKind(kind, title)`).

### 4.8 Balloon help

```tsx
<ClassicyBalloonHelp content="Click to open" title="Open File" position="top-left" delay={600}>
    <ClassicyButton>Open</ClassicyButton>
</ClassicyBalloonHelp>
```

- Positions: `top-left | top-center | top-right | bottom-left | bottom-center | bottom-right` (default `top-left`); `delay` default 600 ms.
- Rendered via portal into `#classicyDesktop`, so never clipped by overflow.
- The wrapper is `position: relative; display: inline-block`. If that breaks
  your layout, use the hook instead — zero added DOM:

```tsx
const { handlers, balloon } = useClassicyBalloonHelp(myRef, { content: 'Hi', position: 'top-right' })
return <div ref={myRef} {...handlers}>target{balloon}</div>
```

- Globally disabled via `dispatch({ type: 'ClassicyDesktopSetBalloonHelp', disableBalloonHelp: true })`.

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
| `FindFile` | Find File (the Finder's File ▸ Find…, ⌥F, and the Apple menu): search the file system, and the host's search sources (§11, "Find File") | always on |
| `ClassicyControlPanels` | Appearance, Sound, Date & Time, Drive Setup, Screen Saver, Control Strip, Apple Menu Options and Mac OS Easy Open panels | always on |
| `SimpleText` | Text editor | `disableSimpleText` |
| `HyperCard` | Stack player (+ `HyperCard/Editor/*` authoring UI) | `disableHyperCard` |
| `PDFViewer` | PDF viewer | `disablePDFViewer` |
| `MoviePlayer` | QuickTime movie player | `disableMoviePlayer` |
| `QuickTimePictureViewer` | Picture viewer | `disablePictureViewer` |
| `WebViewer` | Web browser | `disableWebViewer` |
| `Calculator` | Four-function calculator (Apple menu and Applications) | `disableCalculator` |
| `AppleGuide` | Help system extension | always on |
| `ClassicyApplicationSwitcher` | The Application Switcher extension: the Application menu's tear-off palette and switching applications from the keyboard (§4.12) | always on (the chord can be turned off by the user) |

The components are still individually exported (all take no props) for
advanced setups that build their own desktop shell. The control panels
are also individually exported (`ClassicyAppearanceManager`,
`ClassicyDateAndTimeManager`, `ClassicyDriveSetup`, `ClassicySoundManager`,
`ClassicyScreenSaverManager`, `ClassicyControlStripManager`,
`ClassicyAppleMenuOptions`; the Date & Time panel has Mac OS 8.5's Help
button at its lower left, opening its Apple Guide topic, `date-and-time`),
and `PDFViewerDocument` (`{ url, data?, onLoadError? }` — data = gzip+base64url bytes;
`onLoadError(error)` is called once when the document cannot be loaded, after
"Couldn't load this PDF." shows) is a standalone PDF renderer with zoom/pan
usable inside any consumer window.

A document a bundled viewer cannot read (any document reaches Movie Player,
Picture Viewer, PDF Viewer and HyperCard through the Finder's Easy Open
dialog) closes its window, and the application says "The document “…” could
not be opened." in its own stop alert, in front (HyperCard keeps its own
sentence for a file that is not a valid stack); `useResolvedMediaSource(url,
data, mimeType, onError?)` reports `_data` it cannot decode to `onError`,
never as an unhandled rejection.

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

Exported zod schemas / types / guards: `MoviePlayerOpenFileSchema`,
`MoviePlayerData`/`isMoviePlayerData`, `PictureViewerOpenFileSchema`,
`isPictureViewerData`, `PDFViewerData`/`isPDFViewerData`,
`WebViewerOpenUrlSchema`, `WebViewerData`/`isWebViewerData` (prefer
`parseAppData` for new code).

### 4.11 Notifications (the Notification Manager)

An app or a host asks for the user's attention, from anywhere (outside React
included), the way the Mac OS Notification Manager let a background
application do (Inside Macintosh: Processes, ch. 5, pp. 5-3 to 5-11):

```ts
import { classicyNotify, removeClassicyNotification } from '@classicy/classicy'

const id = classicyNotify({
    appId: 'Mail.app',                      // required: the app asking
    message: 'You have 3 new messages.',    // optional: a note alert with OK
    sound: true,                            // optional: the user's alert sound
    onResponse: (id) => {},                 // optional: after OK
})
removeClassicyNotification(id)              // NMRemove
```

| Field | Default | What it does (the `NMRec` field) |
|---|---|---|
| `appId` * | — | the app asking; a missing or empty one posts nothing (`""` returned, one `classicyLog` error) |
| `mark?` | `true` | a ◆ beside the app in the Application menu (`nmMark`), while the app is listed there and in the background: the front app keeps its ✓ ("the diamond is replaced by a checkmark", p. 5-4) |
| `icon?` | the app's icon, as the Application menu shows it | the small icon that blinks in the menu bar (`nmIcon`); `false` for none |
| `sound?` | none | `true`, the user's alert sound; a string, a sprite of the loaded sound packs (`nmSound`). Played once through the sound manager at the alert volume (system volume × `Appearance.alertVolume`), silent while muted (`classicyAlertVolumeSoundAction`) |
| `message?` | none | a non-empty string shows a note alert with that text and an OK button (`nmStr`, Figure 5-2), once |
| `onResponse?` | — | called once with the id, last (`nmResp`): after the alert's OK, or, with no alert, once the request is presented; never for a request removed first. An exception it throws is logged, not rethrown |
| `removeOnActivate?` | `true` | remove the request when its app comes to the front (below) |

What the user sees, in the reference's order (p. 5-4): the mark, the
blinking icon, the sound, then the alert.

- **The icon** blinks over the Application menu's title when the request
  marks an app that menu lists, else over the Apple menu's (p. 5-4; a
  request from an app that is not open, or with `mark: false`, blinks over
  the Apple menu). Each title shows its requests' icons in turn, then its
  own, each for `CLASSICY_NOTIFICATION_BLINK_MS` (exported; 1000 ms,
  measured on Mac OS 8.1 under Infinite Mac, 1002 ms on average over 11
  frames, and the System 7.1 Notification Manager's 60-tick wait; Inside
  Macintosh says only "periodically"), so one request's icon alternates
  with the title's own; with icons over both titles the two alternate half
  a period apart. The timer runs only while a title blinks where it is
  drawn: once a second, twice while both titles blink, never under window
  placement. For users who prefer reduced motion
  (`prefers-reduced-motion: reduce`) nothing blinks: each title shows its
  first request's icon steadily. While a menu of the bar is open the blink
  stops on the frame it showed, and the open title itself shows its own
  icon, as Mac OS 8.1 draws them (observed on Infinite Mac: with the
  Finder's File menu open the Application title kept whichever icon it
  showed; with the Application menu open its title showed the front
  application's icon, at every phase tried; the title crops, twelve
  frames each, are `packages/appearance/platinum/resources/screenshots/mac-os-8.1/platinum-81-blink-filemenu-open-sheet.png`
  and `platinum-81-blink-appmenu-open-sheet.png`, the open menu
  `platinum-81-appmenu-notification-open.png`). The Apple title's case is
  inferred from the Application title's, not observed: it is the same
  Menu Manager tracking and the same `NMTask` that does not run during it,
  but a stock 8.1 has nothing that posts an unmarked request (every
  request there comes from an application, marked, so it blinks over the
  Application menu), so no icon blinks over the Apple menu to watch. On a
  request's frame the Application menu's title is that request's icon
  alone, centered in the title, as Mac OS 8.5 draws it (observed on
  Infinite Mac, the 8.5 audit's F1: Script Editor's 1-bit icon at x
  584-599 of the Finder's 555-628 title, the name gone, the grip, the
  title's width and the clock unmoved;
  `resources/screenshots/mac-os-8.5/platinum-85-appmenu-blink-name.png` and
  `-blink-request.png`): the title carries
  `classicyDesktopMenuAppSwitcherRequest`, and the base sheet hides the name
  (`visibility: hidden`, so its width is kept) and moves the icon to the
  middle of the title's contents on a whole pixel (`round(up, 50%)` less
  half the icon, which is 8.5's Menu Manager place, the title's left plus
  half its width less the icon's, rounded down, while the end padding is the
  start's plus one, as Platinum's are; with equal paddings only for an even
  content width). The other frame is the front application's icon and
  name. A title showing its icon alone (the grip's setting, or System 7's)
  swaps the icon in place, as Mac OS 8.1's icon-only title does. While a title carries requests it
  carries an `aria-description` naming their apps ("Mail requests your
  attention", "Mail and Chat request your attention";
  `classicyNotificationMenuBarDescriptions`).
- **The alert** is a `ClassicyAlert` (note icon, the message as its label,
  OK), one request at a time, oldest first; the others wait their turn. It
  opens over the front application (`useFrontAppId()`; an extension's
  floating window, Apple Guide's, never hosts it), as a window of that app,
  so it makes no other app active. The one exception is a dialog an
  extension put up over the front app while it holds the focus: the alert
  is then that extension's window, over the dialog, so answering it hands
  the focus back to the dialog (`ClassicyWindowDestroy` focuses the
  extension's open modal first) rather than to the front app under it. It
  plays no sound of its own (`playSound={false}`):
  the request's `sound` is its only sound. It stays that app's window only
  while the app is open and shown: should it quit or be hidden, the alert
  moves to the app in front (else the Finder, else the first shown
  application), and with no app shown it waits, drawing nothing. Its
  window id carries a per-page token, and no modal window's record is
  persisted, so an alert open at a reload leaves nothing behind. A `sound`
  naming a sprite no registered pack has plays nothing and is logged once
  (`ClassicyNotification`).
- **Requests stay** until they are removed, as the reference's do: the mark
  and the icon remain; the sound and the alert are presented once (p. 5-5).
  A request is removed by `removeClassicyNotification(id)` (which also
  dismisses its alert, unanswered, if it is showing or waiting); when its
  app comes to the front (it becomes the front application, `frontAppIdOf`;
  the raw `focusedAppId` is not read, so a click from Apple Guide's floating
  window back to the app in front, or an extension's dialog handing the
  focus back, brings nothing forward), unless
  `removeOnActivate` is `false`, which is what Inside Macintosh asks an
  application to do ("you can do this in the response procedure or when
  your application returns to the foreground", p. 5-6): the Notification
  Manager itself never removed a request; and when its app quits (an open
  app closing), as the Notification Manager flushed a quitting
  application's requests. A request posted by the front app for itself
  stays until the app comes forward again, or until the user answers its
  alert (below). With no app in front the alert opens as a window of the
  Finder or of the first shown application, which may be the notifying
  app, and opening it focuses that app; that focus is the alert's, not the
  user's (Mac OS's alert never changed the front process), so it removes
  nothing. When the user answers an alert its own app hosts (the front
  app's own request, or that fallback), they have attended to that app:
  the request is removed after `onResponse`, unless `removeOnActivate` is
  `false`; the app's other requests stay until it comes forward again. A
  request for an app that is not open stays until it opens (which brings
  it forward).
- **Presentation needs a desktop.** `ClassicyDesktop` mounts the controller
  that plays the sound, shows the alert, calls `onResponse` and removes
  requests; a request posted before it mounts is presented once it does,
  and each request's sound and alert are presented once, across remounts.
  While a boot screen covers the desktop, presentation waits (sound, alert
  and response), as the system notified the user "after the startup
  process completes" (p. 5-10): Classicy's own startup screen and the
  power-on overlay before it, and a host's own `bootScreen` that calls
  `useClassicyBootScreenActive(visible)`. It is the same hold a theme
  link's alerts wait on (§8 "Theme links"; `Boot/ClassicyBootScreenActive.ts`,
  read with `useClassicyBooting()`); a host boot screen that does not call
  it holds nothing. The hold lasts as long as a caller passes `true` and
  stays mounted, so pass the screen's real visibility: a host boot screen
  kept mounted and hidden by CSS while it still passes `true` silences
  every notification for the session (no sound, no alert, no
  `onResponse`) and holds every theme link's alert.
  Under a package whose `layout.menuBar.placement` is `"window"` there is no
  Apple or Application menu, so the mark and the icon are not drawn; the
  sound and the alert still are.
- **Session state.** Requests live in a module store, never persisted.

Reading: `useClassicyNotifications()` (the installed requests, oldest first;
`useSyncExternalStore`), `listClassicyNotifications()`,
`getClassicyNotification(id)`, `subscribeClassicyNotifications(listener)`,
`useClassicyNotifiedAppIds()` / `getClassicyNotifiedAppIds()` (the apps a
request marks). Each `ClassicyNotification` is `{ id, appId, message?, mark,
icon?, sound?, removeOnActivate, onResponse? }`, frozen. For a list of apps
of your own (a palette of the same apps), pass the marked set to
`appSwitcherAppsFrom(apps, overrides, { notifiedAppIds, frontAppId })`:
each entry gets `notified: true`, and `appSwitcherEntryMark(entry, front)`
gives the menu item's `{ checked, mark? }`. Pass `frontAppId:
useFrontAppId()` too, as the menu bar does, so the front application alone
is `focused` (an extension's floating window never takes the ✓) and a front
extension's entry carries `extension: true`. `classicyNotificationMenuBarIcons(requests,
listed, iconFor)` sorts the icons onto the two titles.

The ◆ is `ClassicyMenuItem.mark: "diamond"`: the item's mark column carries
`classicyMenuItemDiamond` beside `classicyMenuItemCheck`, unless the item is
checked, and the package draws it (Platinum: Charcoal 12's 7 × 7 diamond
from Mac OS 8.1, pixel art on the title's baseline, as its check is;
System 7: Chicago 12's 7 × 7 diamond from Figure 5-1's bitmap as pixel
art, its top on the check's). The glyph sits in the
`aria-hidden` mark column, so the item carries `aria-description="Requests
your attention"`.

**HyperCard stacks may not post notifications** (story 0225-ci7's ruling):
there is no scriptable action for it. HyperTalk had no Notification Manager
command of its own that we found, and a request can play a sound and put up
a modal alert, which an untrusted stack should not be able to repeat at the
user. A host that wants it builds it on its own action and allowlist.

### 4.12 The Application Switcher

Mac OS 8.5 let the user tear the Application menu off into a floating
palette of the open applications, and switch applications from the
keyboard. `ClassicyDesktop` mounts `ClassicyApplicationSwitcher`
(`src/SystemFolder/Extensions/ApplicationSwitcher/`), a background extension
(`ApplicationSwitcher.app`, listed in the Extensions folder) that does both.
The references are Mac OS 8.5 on Infinite Mac (captures in
`packages/appearance/platinum/resources/screenshots/mac-os-8.5/`), its Mac
OS Help page "Switching between open programs", and HIG7 pp.93-95
("Tear-Off Menus").

**The Application menu's title.** As Mac OS 8.5 draws it (observed on
Infinite Mac; captures `platinum-85-appmenu-title-finder.png`,
`-title-long-name.png`, `-title-icon-only.png`, `-grip-pressed.png` and
`-grip-drag-cut.png`): the front application's small icon, then its name
(`titleClassName` `classicyDesktopMenuAppSwitcherName`), in a title as wide
as that name, so an application opening behind it changes nothing and a
switch moves the clock and the bar items left of it (8.1's title was the
icon alone; 8.5 named it). No width is reserved for the other open
applications' names any more (`titleWidthSamples`). Its left edge is a grip,
a part of its own beside the title (`data-classicy-part="switcher-grip"`,
`classicyDesktopMenuAppSwitcherGrip`, `ClassicyAppMenuTitleGrip.internal.tsx`),
so a press on it never opens the menu or tears it off, closes an open menu,
and moves no focus. Dragged, the title follows the pointer live
(its border box on the bar's `--classicy-app-menu-title-width`), as narrow
as its icon alone and as wide as its whole name, the name cut with an
ellipsis between; let go, a drag right leaves the icon alone and a drag left
the name (8.5: 19 px right, 11 px left), unchanged when let go where it was
pressed; Escape cancels, a lost pointer stream ends it where it is. The
result is one setting for every application, `ClassicyDesktopSetAppMenuName`
(`System.Manager.Desktop.appMenuShowsName`, persisted; TN1142's Menu
Manager: "It is now possible to remove the current application's name from
the application menu"). Collapsed, the title carries the `collapsed` state
and its name is not drawn; its accessible name is its icon's text, the
application's name. The grip is an ARIA window splitter (`role="separator"` on an `<li>`, an
item of the bar's list as every child of the bar's `<ul>` must be;
`aria-valuenow` 100 with the name, 0 without), out of the Tab order as the
bar's titles are (`tabIndex` -1: 8.5 has no key for it), and focused, it
takes Left Arrow or Home (name), Right Arrow or End (icon alone) and Enter
(toggle). The look is the package's: Platinum draws 8.5's grip pixel for
pixel (`_Menu.scss`) and the title's geometry from its `menuBar` knobs (§8);
System 7 hides the grip and draws the title as its icon alone, as 7.5.5
does, whatever the setting.

**Tearing off.** With the mouse button held from a press on the Application
menu (its title, or the open menu), dragging past the menu's bottom (three
pixels, HIG7 p.93) shows a dotted outline of the menu, centered across the
pointer with its bottom edge at the pointer, as 8.5 draws it; back over the
menu the outline goes, and letting go past the bottom closes the menu and
opens the palette at the outline's top-left corner, kept on the desktop (no
further left than its edge or up than the menu bar's underside, no further
right or down than leaves the outline's box on it:
`classicyAppSwitcherTearOffPosition`). The release and the click the
browser sends after it are the tear-off's (stopped on the document in the
capture phase), so a window under the pointer never comes forward: 8.5
never switches applications on a tear-off. A press on the closed
title pulled down past it opens the menu first. Escape or a lost pointer
stream ends the drag with nothing torn off, and nothing tears off while a
modal window is open (8.5 dims the Application menu's title under a dialog:
`platinum-85-appmenu-modal.png`). Tearing off again moves the
palette: one copy at a time (HIG7 p.93). The tracker is
`ClassicyAppSwitcherTearOff.internal.tsx`, mounted in the screen menu bar
(none under window placement, which has no Application menu).

**The palette.** A utility window (`windowType="utility"`, `utilityTitle`)
titled "Applications", with a bevel button for each application the
Application menu lists, in its order: the front application's held down
(`aria-pressed`), a hidden application's icon dimmed by the package's
`iconDimming` rule (`hiddenApp`), as the menu dims it. 8.5's palette draws
no ◆ for an application a notification marks (its menu does:
`platinum-85-switcher-notification.png`), so the palette has none. A click
switches to the application through the menu's path (`focusApp`: a hidden
one is shown); an Option-click also hides the application that was in
front. The zoom box sets its options, as in 8.5: a click shows or hides the
names, an Option-click switches small (16) and large (32) icons, an
Option-Shift-click switches vertical and horizontal (the drag bar then runs
down the left side: close box at the top, zoom and collapse boxes at the
bottom); a column of small icons without names draws no title and no
collapse box. It is an extension's menuless window, so it floats in the
desktop's floating layer (§11) above every application's windows, stacking
by recency with Apple Guide's, and never takes the menu bar, the focus, the
keyboard or the chord scope from the front application: activating an
extension whose only open windows are menuless (`ClassicyApp`'s container
click, `ClassicyAppActivate`, `ClassicyAppFocus`) raises its most recent
window through `focusWindow`'s floating path and never marks it focused
(`focusApp`); a press anywhere in the palette moves no DOM focus (its
default is prevented in the capture phase), and a switch from it releases a
focus left in another application or on a palette button, so typed keys,
Enter and Space included, reach the application switched to. A hidden
application's button, like its Application menu row, has the accessible
description "Hidden". More applications than a column the desktop can hold
wrap into another column (another row, horizontal): the line comes from the
desktop's capacity (its height from the menu bar's underside, and no more
than the window's maximum height, its computed `max-height` resolved in
pixels, `classicyCssLengthPx`: a browser reports it as `calc(100% - 54px)`;
or its width), less the palette's own frame,
filled by the buttons' natural sizes (`classicyAppSwitcherPaletteLines`:
the most per line whose grid fits, each track as large as its largest
button, the list's gap between; so a line that fits by the sum of its
buttons stays one line). The stylesheet sizes the wrapped grid's tracks the
same way (`max-content`), so a wrapped palette never shrinks to the room
left of where it sits, squeezing its names, and keeps its shape when moved.
The natural sizes are read from copies of the buttons, laid out together in
one hidden, unwrapped copy of the list as large as its content, placed
beside the palette's list and removed at once: a copy's size along the line
(its height in a column, its width in a row) is its button's natural size,
which the palette's own wrap never changes, so the count always settles;
across the line the copies stretch to the largest, as the list's buttons
do, so that size is no button's own. The count
starts when the buttons' list mounts, not when the window's record exists:
after a reload the record is there from the first render, and the window
draws a render later, once the desktop's floating layer has committed. It
is made again when the desktop resizes (from the natural sizes it holds:
no copy is built), when a
button resizes and its natural size with it (a metric edit, a theme switch,
a font that loads late; the copy is built only when a button's box is no
longer what it was when the sizes were last read, and a resize the wrap
alone caused counts nothing),
when the theme changes (the frame and the menu bar's height) and when its
buttons (each keyed by its application's id, so another application of the
same name is another button, counted and watched), options or collapse
state change, never on a move, so a palette
dragged partly past an edge keeps its
shape and clips like any window. Across (horizontal), the window's contents
lay the list out as a stretched flex item, so the list's whole box, a
package's margin and border around the buttons included, fits the height
the drag bar gives the window (Platinum's well closes at the bottom, as
8.5's does). Collapsed across, it keeps its height and shows its drag bar
alone, down its side, so its close, zoom and collapse boxes stay in reach
(the base sheet: the hidden contents keep their height and give the window
no width; a utility window's collapsed height, a bar across the top, cut
off the zoom and collapse boxes there); down a column it collapses to its
bar, as 8.5's does (`platinum-85-switcher-collapsed.png`).
`node bin/check-app-switcher-palette.ts --port <n> [--browser
chromium|firefox]` checks it in a browser, in a served static Storybook's
`ManyApplications` story (jsdom lays nothing out: the unit tests run on a
layout model): down a column with large and small icons, and across a row
with large and small icons, on desktops of several sizes, the palette
settles, the window cuts no button and no part of the list, the count is
the most the desktop holds, the copy it read was hidden and unwrapped, and
each copy's size along the line was that button's laid out alone; across,
the list with its margin fills the window's contents from top to bottom;
collapsed across, its three boxes lie inside it and are what a click there
hits, and a click on the collapse box expands it with its list where it
was. In the `Persisted` story, whose page keeps its desktop state as a
host's does (Storybook's `parameters.classicy.persistence`,
`storybook/.storybook/StorybookSavedDesktop.ts`; every other story saves
nothing), it waits for the desktop to save a wrapped column, then reloads
twice (moving the palette between): each reload draws the palette from its
saved window record, where it was left (the story tears nothing off once
the palette is open), counted and wrapped as above, and counted again on a
resize. In the `Palette` story the palette with names is 158 pixels wide;
under System 7 no palette is drawn. Firefox needs a Playwright that has it
(`$PARITY_PLAYWRIGHT`). 8.5's palette with more applications than
its screen holds was not observed (the emulator hung while they were
launched); Classicy wraps only a line the desktop cannot hold at all. Like 8.5's, the switcher shows no icon in the startup
parade (`platinum-85-startup-parade.png`; `bootIcon={false}`). While a modal window is
open its buttons are dimmed and do nothing, as 8.5's are under a dialog
(`platinum-85-switcher-modal.png`); 8.5 draws the palette above the dialog,
Classicy keeps it under (modal dialogs come above utility windows, HIG7
p.145, and the floating layer sits under the modal bands, §11). Its window record keeps its position, and `paletteOpen` its
open state, so both survive a reload.

**Its look under Platinum** (from `platinum-85-switcher-palette.png` and
its variants, row for row): the floating window's frame, bar and boxes
(`platinum-windoid`, §4.1, "Platinum's window chrome"), with what 8.5 draws
differently from 8.1 (`components/_ApplicationSwitcher.scss`): the bar a
row taller above and below the boxes whether or not it shows its title
(twelve rows inside the bevel), the dots' shade #777777, and the frame
bevel's top right corner the face, as its bottom left one is
(`platinum-windoid`'s `$face-corners`; 8.1's floating window draws it
white); the title in
the small UI font, bold, centered on the window (no dots in the narrow
palette); a sunken well
around a black line holding the buttons with no gap, each a #CCCCCC face in
two one-pixel bevels, the held one #888888, its icon 4 pixels in from its
edge on every side (`--control-padding-loose`: 24 x 24 and 40 x 40 without
names, as `-no-names.png` and `-large-icons.png` draw them) and its name's
box 23 pixels in, its first ink at 8.5's column 24; with names a button is
at least 150 pixels wide (`applicationSwitcher.namedButtonWidth`, §8, on
the core floor), so the palette is 8.5's 158 whatever the names
(`-palette.png`, `-notification.png`, `-modal.png` and `-click.png`), and
a longer name than it holds widens it; the names in the small UI font
(the theme's `--ui-font-small`, else the body font) at
`--ui-font-size-small`, 8 rows tall as 8.5's. 8.5's grays between
Platinum's seven are the theme's black mixed toward its white.

**Switching from the keyboard.** The chord switches to the next application
in the Application menu's order, wrapping, and the same chord with Shift to
the previous one; switching to a hidden application shows it; extensions
are skipped; nothing happens while a modal window is open (8.5's
Command-Tab does nothing under a dialog: `platinum-85-command-tab-modal.png`). It switches at once, with no
overlay, as 8.5's Command-Tab did. The default is **Control-`**
(`CLASSICY_APP_SWITCHER_DEFAULT_SHORTCUT`, `"⌃`"`): 8.5's Command-Tab
belongs to the operating system in a browser (Command-Tab on macOS, and
Alt-Tab on Windows and Linux desktops), Control-Tab and Control-Shift-Tab
to the browser's tabs (they never reach the page in Chromium or Firefox),
and Command to the browser. Any key but a letter is matched by the character typed or by
its physical key (`code`, so Shift-` typing `~` and a layout that types
another character there both match). `ClassicyApplicationSwitcher` reads it
on the document in the capture phase, ahead of the menu bar's dispatcher
and the windows' own keys (8.5 took Command-Tab ahead of the front
application), and leaves a key another handler already took (a
keyboard-equivalent dialog recording, which listens on `window` first) and
any key while the screen saver shows (the saver's alone, whichever of the
two capture listeners runs first). A chord with both Control and Command
needs both held; a letter matches by the character typed (the physical key
only where Option composed another character), so on a layout that moves
letters one key matches it. A switch hands the keyboard to the application
switched to, as 8.5's Command-Tab did and as the palette's buttons do: an
element with the DOM focus outside that application's own windows (a text
field of the application left behind) gives it up, so the keys that follow
reach the new front application; a chord that switches nothing (a modal
window open) leaves the focus where it is. Both
chords are also registered as global shortcuts (`Keyboard.global`, titled
"Switch to the next/previous application"), so the Keyboard Shortcuts topic
lists them and another extension cannot take them.

**Changing the chord.** Help ▸ Keyboard Shortcuts… has a fourth page,
"Switching applications" (`ClassicyApplicationSwitcherShortcutPage.internal.tsx`),
the counterpart of 8.5's Mac OS Help script "Help me modify the keyboard
shortcuts" (whether to use a shortcut at all, then a modifier and a key): a
checkbox, "Use a keyboard shortcut to switch applications", and a
`ClassicyKeyboardEquivalentField` that records the chord for the next
application. A chord needs Control, Option or Command and no Shift (Shift
reverses it; `classicyAppSwitcherShortcutProblem`), and may not be one the
system menus, the Help menu, another extension's global shortcut or any
open application's menus use (its windows' menus, the front application's
published menu, and the chords an application claimed while in front, for a
windowless menu; `classicyAppMenuEquivalentsInUse`), with or without Shift
(the previous-application chord), Control and Command counted as one (a ⌘
menu command answers to Control too; `classicyAppSwitcherChordConflicts`):
the refusal names the command and its application ("Quit in
Calculator").

**State and actions.** `apps["ApplicationSwitcher.app"].data`
(`ClassicyApplicationSwitcherData`, `classicyApplicationSwitcherSettings`
fills the defaults): `paletteOpen`, `paletteAt` (where a palette with no
window record yet opens), `showNames` (default `true`), `iconSize`
(`"small"`), `orientation` (`"vertical"`), `keyboardCycling` (`true`) and
`cyclingShortcut` (`"⌃`"`); the palette's position is its window record's
(`apps["ApplicationSwitcher.app"].windows.applications`).

| Action (prefix `ClassicyAppApplicationSwitcher`) | Payload | Does |
|---|---|---|
| `TearOff` | `{ position?: [x, y] }` (desktop coordinates) | opens the palette, there when given (moving an existing window record) |
| `Close` | — | closes the palette |
| `SetPalette` | `{ showNames?, iconSize?: "small" \| "large", orientation?: "vertical" \| "horizontal" }` | sets the palette's options |
| `SetCycling` | `{ enabled?: boolean, shortcut?: string }` | turns keyboard switching on or off, or sets its chord (refused unless usable) |
| `Cycle` | `{ direction: 1 \| -1 }` | switches to the next or previous application |
| `Switch` | `{ app: { id }, hideFront?: boolean }` | switches to an open application (refused for an extension, a closed app, or under a modal window); `hideFront` hides the one that was in front |

None is scriptable. Helpers: `nextClassicyAppSwitcherAppId(ids, frontId,
direction)`, `classicyAppSwitcherChordDirection(shortcut, event)` (`1`,
`-1` or `0`), `classicyAppSwitcherReverseShortcut(shortcut)`,
`isClassicyAppSwitcherShortcut(shortcut)`, `classicyAppMenuEquivalentsInUse(sources)`,
`classicyAppSwitcherChordConflicts(inUse)`; internal (in the `.internal`
tracker and palette modules, out of the barrel):
`classicyAppSwitcherTearOffPosition(outline, desktop, menuBarHeight)`,
`classicyAppSwitcherPaletteLines(space, chrome, naturalSizes, gap?)`
(`space`: the room the desktop has along the line; `chrome`: the palette's
own frame along the line, what lies before the first button and after the
last, together; `gap`: the list's, between tracks),
`classicyCssLengthPx(value, whole)` (a computed length holding a percentage,
in pixels).

**Per package.** A package's `layout.applicationSwitcher.palette` (§8,
"Layout declarations") is `"tearOff"` (the default) or `"none"`. System 7
declares `"none"`: System 7.5's Application menu had no tear-off, and there
is no 7.5 palette to draw, so the menu does not tear off there and the
palette is not drawn (its state is kept, so switching back to Platinum
shows it again). The keyboard chord is behavior every package shares.

**The Application menu's order.** `appSwitcherAppsFrom` lists the
applications alphabetically by the name shown (the package's display name
included; a tie by id), as 8.5's Application menu and palette do
(`platinum-85-appmenu-order.png`) and 8.1's menu does
(`mac-os-8.1/platinum-81-appmenu-order.png`: Scrapbook, Note Pad, Key Caps
and Calculator launched in that order are listed Calculator, Finder, Key
Caps, Note Pad, Scrapbook, Stickies), so the menu, the palette and the
chord share one order, independent of the store's key order.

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
  warning. Platinum's seventeen faces are `.woff2` files in `dist/assets/`.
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
  the base tree alone. `resolveClassicyThemeAsset(kind, dottedPath, theme)`
  resolves for a theme that need not be active (a preview of a sibling
  theme): `theme.package` (Platinum when absent) at `theme.assetVariant`,
  else its base tree, never the active theme's variant, with no warning.
- **Per-theme variants**: `registerClassicyAssets(kind, packageId, tree, {
  variant: "bw" })` (and `registerClassicyCursors`/`registerClassicySystemArt`
  with the same last argument) registers an extra tree for a named variant of
  the package (`CLASSICY_ASSET_VARIANT_NAME`: a letter or digit, then letters,
  digits, `_` or `-`, at most 64), deep-merged like the base tree. A theme
  selects it with `assetVariant: "bw"`, which the schema, theme files,
  persistence and custom-theme forks keep. The variant applies while the
  active theme belongs to the drawn package, and to another package's theme
  only when one of the drawn package's built-in themes names that variant
  (its knobs then complete from that built-in, §8; story 0235-xgi: a
  Platinum theme naming `bw` draws System 7's 1-bit art under System 7);
  `variant` defaults to that theme's, and every reader (`useClassicyAsset`,
  `useClassicyAssetTree`, `resolveClassicyAsset`, the published
  `--classicy-art-*` / `--classicy-cursor-*`) follows a theme switch. A
  variant's art is the drawing package's: it is drawn when that package
  takes the variant (the theme is its own, or one of its built-in themes
  names the variant) and registered trees for it. A theme naming a variant
  that draws no art (a misspelled name, a variant its package never
  registered, a variant only another package has) draws the drawing
  package's base assets and is warned once per page with `classicyLog`,
  whichever package draws it and whichever package's id a lookup is made
  with: `Theme asset variant "<v>" is not registered for package "<id>"; its
  base assets are used` for the drawing package when it takes the variant
  and never registered it, and for the theme's own package, when another
  draws, if that package is registered and never registered it either
  (both, when both hold); else `Theme asset variant "<v>" of package
  "<own>" is not drawn by package "<drawing>"; its base assets are used`
  (the variant is its own package's, or its package is not registered,
  and the drawing package takes none of another package's theme). A theme
  with no `package` is the default package's. So a System 7 Custom theme
  naming `sepia` drawn under Platinum warns for `"system7"`, System 7's
  1-bit theme drawn under Platinum warns that `bw` is not drawn by
  `"platinum"`, and so does a Custom theme naming `bw` whose package is not
  loaded: one the host dropped, or one a later import registers (a dynamic
  import, as Storybook's Package toolbar does), which is never named as
  lacking a variant it may well have. A theme whose variant the drawing
  package draws logs nothing: a Platinum theme naming `bw` under System 7
  draws System 7's 1-bit art, and the lookups the core makes with Platinum's
  id (`classicyCoreIcon`, `iconImageByType(type,
  CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID)`) read Platinum's base tree, as
  they should (0235-xgi N4). Each warning is checked after the current
  task, against what holds then (trees, or a drawing package, registered in
  the same module evaluation never warn), and one that no longer applies
  leaves no mark, so it is logged if it applies again (a variant another
  package drew, once its own package draws it). Lookups given an explicit
  `variant` (`resolveClassicyThemeAsset`) never warn. A variant is registered by its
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
    `iconImageByType(type, CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID)`), never the
    active package's, so the stored bytes are the same under every package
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
|  | `classicyWindowZoomed` | none (it had no rule; a zoomed window carries no class) |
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
  mixins (one mixin under two names, arguments `($face, $pressed, $glyph)`
  optional) draw Mac OS 8.1's box: a #222222 border around the registered
  face, `--classicy-art-window-dither`, and the pressed face,
  `--classicy-art-window-control-box-pressed`, while held, so a host using
  them outside a desktop must define both (or accept no face);
  `platinum-window-control-box-border` is the old #222222 border and inner
  bevel, unchanged. They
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
  `menuitemcheckbox`. A HyperCard tools-palette entry is `role="button"` with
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
  whose variable is one of the 125 named derivations (35 before Part H), or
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
  Inside a desktop every theme emits them (they were Platinum's alone, and
  a package that `@use`s the mixins declared them in its own
  `defaults.measurements`, until story 0225-ci7 put them on the core
  floor); a host that includes the mixins anywhere else spreads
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

`ClassicySystemArtKey` is a union of 56 keys. Platinum registers 45 of them;
the rest resolve to `undefined` and their consumers fall back to the stylesheet
default (or draw nothing). Each registered entry is published on the desktop
root as `--classicy-art-<kebab-key>` (pixel art excepted: its
`data:text/x-classicy-pixel-art` sources are no CSS images).

| Registered by Platinum | Notes |
|---|---|
| `appleMenu`, `sadMac`, `startupLogo`, `trashEmpty`, `trashFull`, `aliasBadge`, `helpButton`, `aboutLogo` | read by the menu bar, crash screen, startup screen, Finder, desktop icons, `ClassicyHelpButton`, About This Computer. The Trash art (and the generic folder, the core's `folders/directory.png` and Platinum's 16 px `system.folders.directory.small`) is Mac OS 8.5's, its shadow graded (an 8-bit mask, TN1142), where 8.1's 1-bit mask drew it opaque (the 8.5 audit's F10). Of the other core icons Platinum draws with 8.1's 1-bit mask and opaque #222222, #444444 or #555555 pixels, every one the 8.5 disk holds is now 8.5's, as 8.5 draws it, each solved per pixel from 8.5 captures over two flat backgrounds and composited over both by `platinumIconShadows.test.ts` (integration review G rounds 5 and 6; `resources/README.md`). With an 8-bit mask, a graded shadow: the Clipboard, the System suitcase, System Resources, the System Folder and the Apple Menu Items, Extensions, Fonts, Preferences and PrintMonitor Documents folders, the generic preferences file, the font suitcase (`folders/suitcase.png`, the Fonts folder's), the sound file (`files/sound.png`, the System suitcase's), and the generic document and stationery (`files/file.png`, `files/stationary-black.png`, a gradient fill). With a 1-bit mask, as 8.5 still draws them, their dark pixels 8.5's own opaque shadow: AppleShare, Apple Guide, Ethernet, Contextual Menu, FM Radio, SystemAV, Time Synchronizer, Sherlock, Network Browser, QuickTime Settings, Internet, the caution icon, the Crayon and HTML pickers, PrintingLib (`printer.png`, without its LIB label), and five whose art the core had from elsewhere and now takes from 8.5: the generic extension (`extension.png`), QuickDraw 3D (`extensions/quickdraw.png`), QuickTime and QuickTime MPEG Extension (`extensions/quicktime.png`, `quicktime-mpeg.png`, 8.5's QuickTime 3 Q, not Mac OS 9's blue one) and Sound Manager (`extensions/sound-manager.png`). The rest keep their 1-bit masks and 8.1's opaque shadows because 8.5 offers no capture of them (the test's `NO_85_CAPTURE` names each): hardware and volumes the emulator cannot present (`drives/cdrom`, `dvd`, `dvd-audio`, `dvd-video`, `drive-external`, `floppy`, `floppy-mac`, `floppy-pc`, `network-drive`, `raid`, `rom`; a CD-ROM image mounts there as a SCSI disk); items the 8.5 disk does not hold, most of them later art (`big-switch-off`, `big-switch-on`, `comport1`, `comport2`, `info`, `internet`, `mac`, `mac-wink`, `shockwave`, `files/file-invisible`, `file-pc`, `internationalization`, `photo`, `settings-sync`, `slideshow`, `folders/folder-flip`, `folder-ldap`, `folder-system-protected`, `network/file-server`, `globe`, `globe-animated`, `ldap-directory`, `network-public`, `ssl`, `ssl-invalid`, `usenet`, `user-directory`, `sherlock/search-data`, `search-files`, `sherlock`); and two that are not icons (`quicktime/cc.png`, a 306 x 230 picture; `rich-text-editor/menubar/bold-depressed.png`, a toolbar button) |
| `windowStripes`, `windowStripesRed` | the title-bar stripes, gray and red, in their own colors: one ridge (a white row over a #777777 one; the red art the white row alone, over the theme's dark red), the tile of each stripe band's `background` (`platinum-title-bar-stripes` in `_mixins.scss`); a movable alert box draws 8.5's stripes as gradients instead (`_Alert.scss`) |
| `windowUtilityTexture` | the white pixel of a floating window's raised dot, in a 3 × 3 cell, clear elsewhere: the tile of the dots' bands (`platinum-windoid-dots`), over the theme's #777777 shade a pixel down and to the right (Mac OS 8.5's; the Application Switcher's palette the same) |
| `windowGrip` | the grow-box grip (image) |
| `windowDither`, `windowControlBoxPressed` | a document window's control box face inside its 11-pixel #222222 frame, Mac OS 8.1's and 8.5's stepped diagonal from #999999 to white, and its pressed face (HIGOS8 Figure 5-7); the glyphs over it are the box's own `background` layers, #222222 lines at `--window-control-box-glyph-inset` (`platinum-window-control-box`) |
| `windowUtilityControlBox`, `windowUtilityControlBoxPressed` | a floating window's smaller box faces, Mac OS 8.5's Guide window's (the pressed one derived by Figure 5-7's rule) |
| `submenuArrow`, `popupArrows` (and their aliases `triangle`, `downArrow`) | the submenu triangle (`::after` image) and the pop-up double arrow (the indicator's image) |
| `sliderThumb`, `sliderThumbRect`, `sliderStrikes` | the slider thumb's image layers |
| `tabOutline` | the tab wrapper's image |
| `quickTimeThumbSlider`, `quickTimeVolumeSlider` | the QuickTime controller's seek and volume thumbs, their `::-webkit-slider-thumb` images |
| `navShortcuts`, `navFavorites`, `navRecent`, `navRecentDimmed`, `navNetwork`, `navConnectServer`, `navNewFolder`, `navGrip` | Mac OS 8.5's Navigation Services dialog (`layout.fileDialog.kind: "navigation"`): the Shortcuts, Favorites and Recent buttons' icons (Recent's clock in color while Recent holds an item, `navRecent`, from Appearance's Choose a File, `platinum-85-nav-recent-enabled-512x384.png`, and gray while it is empty, `navRecentDimmed`), the Shortcuts menu's Network and Connect to Server… icons and the New button's folder (`<img>`s), and the size box's grip (`--classicy-art-nav-grip`), each cropped from 8.5's captures, the face transparent. System 7, which has no Navigation Services, registers a transparent SVG for each |
| `halftone`, `halftoneLarge` | the open-icon dot pattern (the mask of `platinum-halftone`'s `::before`, no fallback) and the pre-boot dither |
| `controlStripTab`, `controlStripCollapse`, `controlStripScrollLeft`, `controlStripScrollLeftDisabled`, `controlStripScrollRight`, `controlStripScrollRightDisabled`, `controlStripModuleArrow`, `popUpSliderTrack`, `popUpSliderThumb` | `ClassicyPixelArt` rows (`<ClassicyPixelArt art={key} />`, `useClassicyPixelArtRows`) |

Unregistered by Platinum (11 keys): `zoomGlyph`, `collapseGlyph` (images a package may lay over its control boxes' faces; Platinum draws its glyphs as background layers, so registers neither), `newFolderGlyph` (pixel art the file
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
stays the image's `alt`; Platinum titles its Help menu with the word).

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
the alias badge): a host serving those from another origin must send CORS
headers, in every engine.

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
`resizeL`, `resizeR`. Platinum registers `arrow`, `watch`, `hand`, `resizeLr`,
`resizeUd`, `resizeU`, `resizeD`, `resizeL`, `resizeR`; `ibeam`, `crosshair`,
`resizeNwse` and `resizeNesw` have no Platinum file and stay unregistered, so
the browser's own cursor shows for them.

`useClassicyCursor()` returns a stable `setCursor(role?)` that reads the role
from the registry at call time and sets `document.body.style.cursor`; a role
with no registered cursor (or no argument) restores the default. For a cursor
over one element, use CSS instead: `cursor: var(--classicy-cursor-<role>,
url('data:,')) <x> <y>, <keyword>` (the window grow box and the split-view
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
untrusted trust: `ClassicyDesktopOpenUrl` is on the guarded floor. A document
no application opens goes to the remembered or the one offered application
only when the open's trust may reach it (its routed OpenFile type is
permitted), and otherwise shows the Finder's Easy Open dialog whatever the
trust (it opens nothing by itself); the dialog's choice is the user's and
dispatches `ClassicyAppFinderOpenWith` trusted, while an untrusted
`ClassicyAppFinderOpenWith` reaches the chosen application only when its
OpenFile type is permitted, as any routed open.

---

## 7. File System & Sync Adapters

`ClassicyFileSystem` is a browser-local, localStorage-primary file system using
colon-separated paths (`Macintosh HD:Documents:note.txt`). Access it with the
`useClassicyFileSystem()` hook; mutate ONLY through its methods (`writeFile`,
`mkDir`, `rmDir`, `move`, `load`, `setMetadata`) — never touch `fs.fs` or entries
directly.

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
`exists` (never replaces). `moveClassicyFileSystemItems(fs, paths, destination,
dispatch, { desktopLocation? })` (`ClassicyFileMove.ts`) is the Finder's
wrapper: moves, dispatches `ClassicyAppFinderPathsMoved { moves: {from, to}[] }`
(Finder windows follow moved folders), places desktop icons, and shows an alert
for the first refusal.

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
dispatch)`, `restoreClassicyTrashItems(fs, paths, dispatch)`. A drop on the
Trash routes through `moveClassicyFileSystemItems`. Special menu:
`ClassicyDesktopShowSystemDialog { dialog: "emptyTrash" | "resetPram" | null }`
(`Desktop.systemDialog`, never persisted, like the refusal alerts'
`Desktop.errorDialog`); `classicySpecialMenuItems(dispatch, idPrefix, {
trashEmpty }?)` (the third argument optional: called as 3.7 calls it,
`(dispatch, idPrefix)`, Empty Trash… is live) and `ClassicyEmptyTrashAlert`
(`{ itemCount, size?, onEmpty, onClose }`: without `size`, as 3.7 rendered
it, the text names no disk space, "The Trash contains 2 items. Are you sure
you want to remove these items permanently?"; with `itemCount` 0 it draws
nothing and calls `onClose` at once) are the shared pieces. Empty
Trash… is dimmed while the Trash holds nothing (the Special menu's and the
Trash icon's contextual one), as Mac OS 8.1 dims it, and the alert is 8.1's
caution alert, with no second line: "The Trash contains 1 item. It uses
zero K of disk space. Are you sure you want to remove it permanently?", or
"The Trash contains 724 items, which use 60.1 MB of disk space. Are you
sure you want to remove these items permanently?" (Infinite Mac). It counts
every item in the Trash, its folders' contents included, as 8.1 does
(`classicyTrashItemCount`: a trashed folder of 723 items is 724, an empty
folder 1). The disk space is the Trash's files' total (`classicyTrashSize`,
a server's size waited for `CLASSICY_TRASH_SIZE_WAIT_MS`, 1 s, else counted
as nothing) in the Finder's format (`classicyFinderDiskSpace`: "zero K",
whole K to a megabyte, "504K", then "60.1 MB", as 8.1 wrote them); the
alert is drawn once that total is known. A
dispatched `emptyTrash` with nothing in the Trash closes again and draws
nothing. `ClassicyDesktopShowErrorDialog { title?, message, finder? }`:
`finder: true` marks one of the Finder's own alerts (its refusals, its alias
alerts), which opens where the package's Finder opens them; without it the
alert is an application's, at the alert position.

### Entry format

An entry is a plain object: underscore-prefixed keys are metadata
(`ClassicyFileSystemEntryMetadata`), non-underscore keys are children.
`_type` is required; everything else optional:

| Field | Type | Meaning |
|---|---|---|
| `_type` * | `ClassicyFileSystemEntryFileType` | one of `file, shortcut, app_shortcut, extension, drive, directory, text_file, markdown, pdf, image, video, audio, stack` |
| `_mimeType` | `string` | MIME type |
| `_creator` / `_format` | `string` | select the opening application for the file |
| `_label` / `_comments` | `string` | standard Mac metadata fields |
| `_url` | `string` | URL to fetch content from; also the target of a `shortcut` |
| `_openIn` | `"classicy" \| "browser" \| "browser-new"` | how a shortcut's `_url` opens (absent = `"classicy"`, the in-desktop WebViewer window) |
| `_data` | `unknown` | file contents; a string read via `resolveFileSystemEntrySource` is gzip+base64url bytes and takes precedence over `_url` |
| `_icon` / `_badge` | `string` / `ReactNode` | icon URL / badge overlay |
| `_createdOn` / `_modifiedOn` | `Date` | timestamps, both on Classicy's clock running: `writeFile` stamps `_createdOn` (unless its metadata gives one) and SimpleText's save `_modifiedOn` from the clock the store registers, the stored `DateAndTime.dateTime` plus the real time since it was written (frozen while paused or held at a bound), as the menu bar's clock runs it, with or without a desktop (the real time with no store loaded) |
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

Browse UI: `ClassicyFileBrowser` (`fs` *, `path` *, `appId` *,
`display? ("icons"|"list")` — switching it keeps the selection, the view
shown next selecting the same items, as Mac OS 8.1's View ▸ as List and as
Icons did, `onSelectionChange?(paths)` — the selected items' paths whenever
they change, in either view, an item that left the folder (moved, trashed,
renamed, removed) dropped from the selection of either view (each Finder
window publishes them for Find File's "in the Finder selection", §11),
`onSelectionTouch?(paths)` — the selection, when a click on the item
already selected alone leaves it as it was (the Finder makes that window's
selection the Finder selection again), `selectedPaths?` — controlled
selection, list view only: while the list shows it, it is the browser's
selection (`selectedPaths()`), and a switch to the icon view carries it,
`dirOnClickFunc?(path, origin?)`,
`fileOnClickFunc?(path, origin?)` — the opened item's zoom origin, when it
has a box, for a window it opens (§4.1, "Zoom rectangles"),
`onMoveItems?(paths, destination, outlineTopLeft)`,
`showInvisible? (true)` — list `_invisible` entries (Finder passes false),
`onDeleteItems?(paths)` — Delete/⌃⌫ with a selection,
`itemContextMenu?(path, selectedPaths) → ClassicyMenuItem[] | undefined` —
right-click on an item, `commandsRef?` — `{ selectedPaths() }`,
`reveal?: { paths, key }` — select those items, alone, whenever `key`
changes, in the view shown (its own selection, set as the selection
rectangle sets it: the icon view's, or the list's table through `select`),
and scroll the first into view once drawn: the Finder's reveal for Find
File's Open Enclosing Folder; clicks and keys then change the selection by
the view's usual rules), with
`ClassicyFileBrowserViewIcons` / `ClassicyFileBrowserViewTable` as the
individual views. With `onMoveItems`, items drag as Mac OS 8 Finder items: a
dotted outline (icon shape ∪ label box) follows the pointer; let go on a folder
or drive (`destination {kind:"folder", path}`) or the desktop (`{kind:"desktop"}`)
the callback moves them. Drop targets are any element marked
`data-classicy-drop-folder="<path>"` or `data-classicy-drop-desktop`
(`CLASSICY_DROP_FOLDER_ATTRIBUTE`/`…DESKTOP…`); windows, the menu bar, the
Control Strip and dialogs block drops. The drag engine is
`startClassicyFileDrag` (`ClassicyFileDrag.ts`); its optional `onStart()` (at
the 4 px threshold) and `onEnd({ dropped, canceled, lost })` (exactly once
per start; Escape and a lost pointer stream, a window `blur`, a
`pointercancel` or the page turning hidden, end it canceled, and only the
lost stream sets `lost`) callbacks are how the views emit
the appearance `dragStart`/`dragEnd` events (§8, "Package hooks"). The desktop's files and
folders live in the invisible `Desktop Folder` on the startup disk; Finder
mirrors it as desktop icons (`kind` `file`/`directory`, `filePath` set).

#### Selection rectangle

A drag from empty space selects icons with a rectangle, as the Mac OS 8.1
Finder does (story 0228-e9l; observed in Infinite Mac, HIG7 pp.288-290
"Selection by Dragging"): on the desktop (from the bare desktop), in a file
browser's icon view (from the space around the icons, the window contents
below them included) and in its list view (from a row's name cell beside its
icon and name, or from below the rows; a press on the icon, the name, a
disclosure triangle or another column is on the row, as before). One engine,
`useClassicyMarqueeSelection` (`File/useClassicyMarqueeSelection.internal.ts`),
serves all three:

- A press without Shift deselects everything at once. The rectangle starts
  once the pointer has traveled `CLASSICY_MARQUEE_THRESHOLD` (2 px) on either
  axis from the press: a 1 px move draws none in 8.1, 2 px does.
- It spans the press point and the pointer, half-open as QuickDraw's rects
  (`classicyMarqueeRect`; an empty one, after a move along one axis, draws
  nothing). An item is touched where the rectangle meets its icon's opaque
  pixels (alpha above half, the drag outline's rule,
  `readClassicyIconOpaqueMask`, read when the rectangle starts and cached by
  image source and size, so a folder of hundreds of items sharing a few
  images reads each image once; a transparent corner of the icon's box does
  not count, and an icon a canvas cannot read counts by its box) or its
  label's box (`classicyMarqueeTouches`). The selection follows it live, as
  it grows and as it shrinks away.
- With Shift held at the press the selection is kept and the touched items
  toggle against it (`classicyMarqueeSelection`; HIG7 p.290). Command (and
  Option) does nothing more than a plain press, as in 8.1.
- A Control-press is not a rectangle: it is Mac OS 8's contextual-menu
  click, and a right-press is the same click (HIGOS8 p.93: "Pressing the
  Control key while clicking on an item displays a pop-up menu … (The
  contextual menu may also be invoked by clicking on an item with the right
  button on a two-button mouse.)"). On the desktop and in a file browser,
  wherever a menu can open (`ClassicyContextualPress.internal.ts`), it does
  what the 8.1 Finder does (Infinite Mac): on empty space (the bare desktop,
  around the icon view's icons, beside a row's icon and name or below the
  rows) it deselects; on an icon or a row it selects it as a press does,
  alone unless it is selected already (then the selection is kept; what a
  menu item acts on is its handler's: Finder's drive menu acts on its one
  drive); it never drags the item or a
  rectangle (moving the pointer tracks the menu); and the menu opens at the
  press. A macOS browser fires `contextmenu` for a Control-click itself;
  elsewhere, where none comes, the press sends one from its target once its
  own task has passed without one (`openClassicyControlPressContextMenu`),
  and swallows the click the browser sends at the release
  (`swallowClassicyPressClick`, the gesture's own click only), as 8.1 had
  no click after it: so in a file browser's list a Control-click no longer
  toggles a row off macOS (Command-click and Shift-click still do; the
  Command-click substitute there, the Windows or Super key, is mostly the
  system's, so in practice discontiguous selection by mouse in the list is
  the Shift-rectangle), and a desktop icon's right-click keeps a selection
  the icon is in. Outside the
  desktop and file browsers, a Control-click is left to the component (the
  lists, `ClassicyTable`, `ClassicyListBox` and `ClassicyTree`, take it as
  Command-click off macOS, and a host's components may use it).
- Release ends it, keeping the selection. Escape cancels it and restores the
  selection from before the press (the 8.1 Finder kept dragging and cleared
  the selection on the queued Escape after the release; the story asks for
  the cancel, as every other Classicy gesture has one). Every other key but a
  bare modifier is held off (`preventDefault`, not passed on) from the press
  to the end, as 8.1 tracked the mouse alone, so an arrow key or type-ahead
  never changes the selection under the rectangle; and the engine compares
  each selection it makes with the selection as it is
  (`getSelection()`), so a change made by code mid-gesture is put right on
  the next move. A lost pointer stream (`onClassicyPointerStreamLost`) ends
  it where it is, as a release would.
- Held past the edge of the window's contents (the `ClassicyScrollArea`
  viewport a file browser scrolls in, less a list's sticky column titles
  where they lie inside it, Platinum's `inList`), the contents scroll a line
  (`CLASSICY_SCROLL_LINE_STEP`, 16 px) at once and every
  `CLASSICY_PRESS_REPEAT_INTERVAL_MS` (120 ms), the scroll arrows' rate
  (HIG7 p.167), until the pointer comes back or the rectangle ends; the press
  point scrolls with the contents, so items scrolled under the rectangle are
  selected.
- Past that edge the rectangle is clipped, never framed again: its sides run
  to the edge and no line is drawn along it, as QuickDraw clipped the
  Finder's frame to the window's contents (8.1, `im/s3-past-3.png`). The
  layer is a clip box, `classicySelectionMarqueeClip` (`aria-hidden`,
  absolute, `overflow: hidden`, at the part of the surface that shows, so the
  rectangle never widens what the scroller can scroll to; it sets no
  `z-index`, `opacity`, `transform` or `isolation`, so it makes no stacking
  context), holding the part `data-classicy-part="selection-marquee"`
  (`classicySelectionMarquee`) at the whole rectangle's geometry, in its
  surface's coordinates. The base sheet gives the part only its place:
  absolute, `z-index` 15 (over icons, 10; on the desktop under every window,
  20 and up, as 8.1 drew the desktop's under the windows over it), no
  pointer events.
- The part carries the desktop's padding-box corner from its own as
  `--classicy-pattern-origin-x` / `-y` (whole px), so a package lays its
  pattern from the desktop, as QuickDraw laid the Finder's from the screen
  (8.1, Infinite Mac: moving the window by a pixel left the frame's checker
  in the screen's phase).
- Platinum draws Mac OS 8.1's two-pixel frame and System 7 the 7.5 Finder's
  one-pixel frame, both the 50% checker in XOR (`mix-blend-mode: difference`
  with white, its white cells at the desktop's odd x + y), each package's
  `selectionMarquee` knobs sizing the pen (`width`) and the checker's tile
  (`tileSize`). QuickDraw inverted an 8-bit pixel's palette index, which no
  blend reproduces, so over a color the frame inverts as RGB does (exact in
  black and white).

**For package authors.** The core draws no look for the rectangle. The base
sheet used to give the desktop's `classicyDesktopSelect` two dotted black
lines; story 0228-e9l removed that look, so an Appearance Package that does not
style `[data-classicy-part="selection-marquee"]` shows an invisible
rectangle (the selection still follows it). Draw the part in your package's
stylesheet, as Platinum's and System 7's `_SelectionMarquee.scss` do, and
give every theme the variables it reads (Platinum and System 7 read their
`selectionMarquee` knobs, which the core floor gives every theme at
Platinum's values, story 0225-ci7's rule; a package reading a knob of its
own that is not on the floor gives it to its themes, since a theme of
another package lacks it and an undefined `var()` voids the declaration). Lay any pattern from
`--classicy-pattern-origin-x` / `-y`, and keep the part's box: the core's
clip box cuts it at a window's edge.

The desktop selects through the store (`ClassicyDesktopIconSelectBox
{ iconIds }`; a Shift-press sends `ClassicyDesktopFocus { keepSelection:
true }`, which focuses Finder without clearing the selection) and keeps the
keyboard: the arrow keys, Tab and type-ahead continue from the selection it
made (`ClassicyDesktopKeyNav.ts`), and a rectangle's selection reports no
keyboard `select` (`ClassicyDesktopIconKeyboardSelection.internal.ts`).

The desktop and the icon view take the arrow keys and Tab by one set of
rules, the Mac OS 8.1 Finder's (Infinite Mac, the 8.1 desktop and an
icon-view window; HIG7 p.282: "the Finder uses arrow keys to change the
selection"): an arrow selects the nearest icon that way
(`nearestIconInDirection`), from the icon selected last for Right and Down
and from the one selected first for Left and Up, and with nothing that way
the selection stays; with nothing selected, Left and Up select the first
icon and Right and Down the last, in reading order (top to bottom, then left
to right: on the 8.1 desktop Left chose Macintosh HD, the top icon, not
Infinite HD, the first by name) (`iconForArrowKey`). Tab and Shift-Tab select
the next and previous icon by the name it shows, from the icon selected
last, and with nothing selected the first and last name (`iconForTabKey`).
At the ends they leave the icons: Tab at the last name moves the keyboard to
the page's next stop after the icons (a dialog, else whatever follows the
desktop in the host's page), Shift-Tab at the first name to the previous
one before them (the Control Strip, a window's last control); in an icon
view, the next or previous stop outside the icons' holder. The selection
stays as it is, and the stop is never another icon of the group
(`moveClassicyFocusOutOf`, `Keyboard/ClassicyTabbable.internal.ts`, which
reads the page's focus order; with nothing after the icons, it puts the
keyboard on the last icon and lets the browser's own Tab leave the page from
there). This departs from 8.1, which wrapped from the last name to the
first: 8.1 owned the screen and its Tab had nowhere else to go, but Classicy
lives in a page, beside a host's content and assistive technology, where a
wrap is a keyboard trap (WCAG 2.2 SC 2.1.2, No Keyboard Trap, a
non-interference criterion), so the requirement wins, as it does for Escape
cancelling the rectangle. The keyboard moves to the icon selected. The list
view's Tab is `ClassicyTable`'s: the list box is one stop, and Tab leaves
it.

The icon view keeps its icons' selection itself (`ClassicyIcon`'s
`selected`, `onSelectedChange` and `onSelectionGesture`), with the 8.1
Finder's rules: a click selects the icon alone, Shift or Command toggles it,
a press on empty space deselects every icon, and a press on an unselected
icon selects it alone at once, while a press on a selected one keeps the
selection. A drag of a selected icon carries the whole selection, as on the
desktop and in the list view: its outline traces every selected icon
(`fileDragParts`), a drop on another folder or the desktop moves every
selected item (`onMoveItems(paths)`), and a drop back in its own folder moves
the selection's other icons as far as the dragged one (`moveBy`, snapped to
the grid; not under "Keep arranged"). The click that ends a drag is no
click: a group nudged and let go over the icon pressed stays selected, as in
8.1 (`ClassicyIcon` ignores the click after a press that became a drag, a
file drag or its own; `ClassicyDesktopIcon` after a file drag). The arrow
keys and Tab change the selection by the desktop's rules (above), the
keyboard moving to the icon selected and scrolling it into view. Its icons
are memoized with stable
handlers, so a selection change redraws only the icons it changes. Its
selection handle (`selectionApiRef`, `{ selectAll, select }`) is lent
through `ClassicyFileBrowser`'s `selectionApiRef` in either view, so the
Finder's Edit → Select All works in icon view too. Its key is the browser's
own, ⌘A (Ctrl-A where that is the browser's), declared `nativeShortcut` like
every editing command (`useClassicyEditMenu`): the app-wide dispatcher leaves
it alone, a text field selects its own text, and the file browser with the
keyboard selects every icon or row (`ClassicyFileBrowser`'s key handler; the
list's table takes it itself). A press on the icon view's empty space puts
the keyboard on its icons (the holder takes focus, `tabIndex` -1), and one
beside a row's name or below a list's rows on the list, so Select All, Delete
and the arrow keys act there after a rectangle, never on the desktop's icons:
the press's `mousedown` is `preventDefault`ed before the focus, since the
browser's own focus would follow the handler and put the keyboard on the
nearest focusable ancestor, the desktop (a text field, the window's controls
and the icons themselves take focus as before; none of them is that empty
space). The browser's `focusTargetRef` is the holder in icon view and the
list box in list view, so a window passing it as `initialFocusRef`, as
Finder does, puts the keyboard there whenever it becomes the focused window.

The list view selects through its table (`ClassicyTableSelectionApi.select`,
which also puts the keyboard cursor and the Shift-range anchor on the first
selected row in the current order, so the arrow keys go on from the
rectangle's rows). The click and double-click ending a press that started a
rectangle on a row are swallowed, so they neither select nor open it: only
the gesture's own (`detail` above 0; a keyboard Space or Enter on a button,
a title-bar control or a link clicks with `detail` 0 and passes), and only
until a task after the first one, or the next press. The list's rectangle is
`ClassicyFileBrowser`'s (it draws it over the list, and tells the list
through an internal context); a `ClassicyFileBrowserViewTable` used alone has
none, and its rows still drag from anywhere in the name cell. A
`ClassicyFileBrowserViewIcons` used alone keeps its own.

### Mirroring to a backend

```ts
import { registerClassicyFileSystemAdapter } from '@classicy/classicy'

registerClassicyFileSystemAdapter({
    id: 'my-backend',
    // journal mode: every mutation, with a persisted monotonic seq (gap = missed delivery)
    onChange: (entry) => { /* { seq, op: "write"|"mkdir"|"rmdir"|"meta"|"load"|"move", path, to? (move), data?, metadata?, unsetMetadata? (move: removed keys), timestamp } */ },
    // snapshot mode: debounced full tree + sha256 hash
    onSnapshot: (snapshot) => { /* { tree, hash, seq, storageKey, timestamp } */ },
    // two-way boot sync; errors degrade to local-wins
    reconcile: async (local) => ({ action: 'useLocal' }),  // or { action: 'replace', tree }
}, { snapshotDebounceMs: 500 })
```

All hooks are optional (capability-based). Register at app entry before
rendering. Re-registering an id replaces it; `unregisterClassicyFileSystemAdapter(id)`
removes it. `flushClassicyFileSystemPending()` writes every storage key's
debounced persist now, as `pagehide` does; a test harness that gives each case
a fresh `localStorage` calls it first, or the next case's first instance drains
the last case's pending write into the fresh storage and reads it back as its
tree. Adapter exceptions are isolated — a faulty adapter can never block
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

### Mirroring the desktop state

The desktop state (`localStorage["classicyDesktopState"]`: the active and
custom themes, windows, icons, the Control Strip, Finder's views and every
other setting) mirrors to a backend the same way, so a signed-in user's look
and layout follow them across devices (story 0229-ymq;
`ClassicyStateAdapter.ts`, implementation `ClassicyStateSync.internal.ts`):

```ts
import {
    flushClassicyState,
    reconcileClassicyState,
    registerClassicyStateAdapter,
} from '@classicy/classicy'

registerClassicyStateAdapter({
    id: 'my-backend',
    // debounced, one at a time: { state, hash, seq, storageKey: "classicyDesktopState", version, timestamp }
    // must throw or reject when it did not store the snapshot
    onSnapshot: async (snapshot) => { /* … */ },
    // at boot, on Classicy's retries and on reconcileClassicyState(); bounded;
    // errors, timeouts and invalid states keep local
    reconcile: async (local, { signal, reason, userActed }) =>
        ({ action: 'useLocal' }),  // or { action: 'replace', state, merged? }
}, { snapshotDebounceMs: 500, reconcileTimeoutMs: 5000 })
```

Register at app entry, before rendering; both hooks are optional, and
re-registering an id replaces it (`unregisterClassicyStateAdapter(id)`,
`getClassicyStateAdapters()`). With none registered nothing changes, and
localStorage stays the primary store either way.

- **The snapshot.** `state` is `sanitizeStateForPersistence`'s output as
  JSON, byte for byte what localStorage holds, so it carries every field
  the build persists, a new one included, and never the built-in themes
  (`availableThemes`; a built-in active theme is its reference,
  `{ id, package, defaults? }`) or session state (the shortcut registry,
  parade icons, dialogs, hidden apps, window gesture flags, HyperCard's
  runtime and undo, the screen saver's `active`, the Browser's history).
  `hash` is the sha256 hex of that JSON. `version` is the
  `@classicy/classicy` version that built it, so a backend can refuse to
  let an older build's copy replace a newer one's.
- **What counts as a change.** The saved state holds the virtual clock
  (`DateAndTime.dateTime`), which the menu bar clock writes once a minute.
  That tick is not a change: whether to send, and `seq`, follow a key that
  leaves `dateTime` out (the sha256 of the saved state without it) plus the
  clock edits this page saw. A write of the clock is an edit unless it is
  the menu bar clock's tick (it notes each one,
  `ClassicyClockTick.internal.ts`) or moves the virtual clock with the real
  one, within 1 s of the last tick or edit (a host running the clock
  itself; one running it faster drifts past that 1 s and counts). So an idle desktop
  sends nothing; a snapshot sent for any other reason carries the clock as
  it is.
- **`seq`** is the version of the saved state in this browser: one more
  each time it changes as above, stored in
  `localStorage["classicyDesktopState:seq"]` (with `:seqContent`), the
  larger of the stored and remembered value, so it grows across reloads
  and follows another tab's. Whether the state changed is judged against
  this page's own last state (the stored one only before it has one), so
  two tabs' different states do not count each other up. Gaps are normal (the local snapshot handed to
  `reconcile`, another tab's snapshots, changes the debounce coalesced);
  two tabs reading the same value may give two different states the same
  number; clearing the site's data starts it again at 1. It orders one
  browser's states, never two devices'.
- **When.** One shared timer, the shortest registered `snapshotDebounceMs`
  (default 500 ms) after the last store change; the localStorage write
  keeps its own 500 ms. An adapter is never handed the key it has (a
  delivery that throws or rejects is logged, `error`, `ClassicyStateAdapter`,
  and forgotten, so the next change sends again), and gets one delivery at
  a time: a snapshot due while one is under way waits, and only the latest
  is sent when it ends, so an older state never lands after a newer one.
  A snapshot still due when the page hides (`pagehide`), on its debounce or
  waiting behind a delivery under way, is sent then, at once and alongside
  that delivery, best-effort, and the pending localStorage write is made
  with it, so the backend never gets a state this browser did not save. An `onSnapshot`
  that cannot store (offline, signed out) must throw or reject: resolving
  tells Classicy the backend has it.
- **Boot reconcile.** `ClassicyDesktop` runs the page's first reconcile when
  it first mounts in the browser, after the local load and migration, and
  draws only its empty shell (as on the server) until it settles. Each
  adapter implementing `reconcile`, in registration order, is offered the
  local snapshot and `{ signal, reason, userActed }` (below), and has
  `reconcileTimeoutMs` to answer
  (default 5000 ms; finite, above 0 and at most 2^31 − 1, else the default
  with a warning); then its `signal` aborts, a late answer is ignored and
  the next adapter is asked, so the desktop waits at most the sum of those
  timeouts. The first valid `replace` wins (unless this computer holds work
  that adapter never took: the user is asked, below): its `state` goes through the
  localStorage load path itself, as JSON (no `__proto__` key survives), the
  same shape check (every container the default state holds must be a
  container of the same kind, before and after the merge, and every app
  record and its windows, every desktop icon and every custom theme an
  object; a `windows` value or window that is no record is dropped by the
  migration, as on a local load), merged over the defaults, `migrateClassicyState` (a state an
  older build saved is upgraded as it would be on load), the built-in active
  theme refreshed from the code and the drawn package's defaults in place of
  another's; then it is saved to localStorage at once and applied. The
  session's `availableThemes` and this browser's `Desktop.fsVersion` (a
  file-system reload epoch) are kept, and a provider's `defaultState` no
  longer seeds (`wasHydratedFromStorage()` is true). The adapters after the
  winner are asked too, with the adopted state as `local`: a `useLocal`
  makes them take it as their next snapshot; a `replace` of theirs is not
  adopted over the winner's: they stay held, with a warning and no retry
  timer, until the host's next `reconcileClassicyState()`.
  The winner is not sent back what it just handed over. An error, a
  timeout or a state without the saved shape keeps the local state with a
  `classicyLog` warning.
- **No snapshot before a successful reconcile.** An adapter implementing
  `reconcile` takes no snapshot (and `flushClassicyState()` counts it as not
  taken) until a reconcile with it has succeeded in this page, a `useLocal`
  or an adopted `replace`; until then the local state may be a new device's
  defaults or an old device's stale desktop, and sent, it would replace the
  account's copy on every device that trusts it. This holds whether or not
  the page loaded a saved state of its own: a saved state can be as stale
  as none. A failed one (error, timeout, invalid state) is asked again
  10 s later (`CLASSICY_STATE_RECONCILE_RETRY_MS`), each failure in a row
  doubling the wait up to 5 minutes (`CLASSICY_STATE_RECONCILE_RETRY_MAX_MS`),
  and by every `reconcileClassicyState()`; a retry is a later reconcile (a
  `replace` is adopted as a restart, below), and its success sends the
  snapshot held meanwhile. A later reconcile that fails holds the adapter
  again. An invalid copy is never overwritten from this device: the host
  repairs or removes it. An adapter registered once the page's first
  reconcile has started is asked on its own at once. Snapshots of every
  adapter also wait while any reconcile runs, and until the page's first one
  settles when one will run.
- **Why it is asked, and whether the user has worked.** The context's
  `reason` is `"boot"` (the page's first reconcile), `"retry"` (Classicy
  asking again after a failure, or an adapter registered after the first
  reconcile) or `"request"` (the host's `reconcileClassicyState()`).
  `userActed` is true when this computer holds work the adapter never took:
  an earlier session left its work unsent (below), or the page has had a
  trusted `pointerdown` or `keydown` since the desktop was last drawn
  (loaded, or an adopted state) and either a press came after the latest
  state the adapter holds (the last snapshot it took, counted when that
  snapshot was built, or its own adopted state; an adapter that has taken
  none counts every press since the desktop was drawn), or the live state
  is not that state. A press counts even when it changes no saved state
  (typing in an open document, which a restart onto another state would
  drop); the state test catches a press's change that lands after a
  snapshot built while the press was down (on release, after a menu's
  flash, from an async handler), which a count cannot bound. One
  capture-phase listener counts the presses from the page's first
  reconcile on, whatever is registered, so the work done while a failing
  request runs, or before an adapter registers late, counts too.
- **Unsent work survives the page.** `localStorage["classicyDesktopState:unsent"]`
  (beside `:seq` and `:reset`) lists, as a JSON array, the ids of the
  adapters this browser holds work for that they never took. An id is
  added, synchronously, when a snapshot comes due for an adapter that is
  held while `userActed` is true, or comes due while a reconcile holds every
  snapshot (a host's request or a retry under way, sent once it settles),
  when a delivery to it fails while `userActed` is true, and when the user
  is asked (below); it is removed when the adapter takes a snapshot built
  after it was added (or one it already had), when its state
  is adopted (Use Saved, a `merged` replace, a host's request), and for
  every adapter by Reset PRAM. Only adapters that take snapshots are
  listed: one that never does could never take the work. At the next boot,
  a listed adapter's context carries `userActed: true`, and its `replace`
  that is not `merged` is not adopted: the boot settles on the local state,
  the desktop draws, the adapter is held with no timer, and the desktop
  asks, as below; a `useLocal` syncs it and sends this computer's state
  (after the snapshot debounce, with no change needed: any `useLocal` while
  `userActed` does), which removes the id. So a reload out of the alert, or a backend
  down for the whole session, never drops the work unasked. An id whose
  adapter is not registered is ignored (and kept). A snapshot sent as the
  page hides is taken to have landed: the page is gone before it can learn
  otherwise. A host can close that gap itself: a snapshot carries this
  browser's `seq` and `hash`, and `reconcile` gets `local` with both, so an
  adapter that keeps, per browser, the last `seq` it stored sees at the next
  boot that `local.seq` is past it, and can answer `useLocal` or a `merged`
  replace (Classicy gives no browser identity; the host keeps one).
- **A boot or a retry never replaces the user's work unasked.** On a
  `"boot"` or a `"retry"` with `userActed`, a valid `replace` is not adopted
  on the spot: the adapter stays held, its retry timer stops, and the
  desktop shows a caution alert (`Desktop.systemDialog` `"syncChoice"`,
  never persisted; it waits while another system or error alert is up):
  "Use your saved settings on this computer?" — "This computer has changes
  that were never added to your saved settings. Using the saved settings
  replaces this computer's, and those changes are lost. Keeping the
  current settings replaces the saved ones on every computer that shares
  them." That holds at boot, on a retry and after a late registration.
  **Use Saved** adopts the answer, a restart; **Keep Current** keeps this
  desktop, marks the adapter synced and sends it. Neither is the default,
  since either may lose work (HIG7 p.206: "Don't use a default button if
  the most likely action is dangerous ... When there is no default button,
  pressing Return or Enter has no effect"), and the alert, not a button,
  takes the keyboard focus (`ClassicyAlert`'s `defaultButtonId={null}`),
  so a keystroke meant for a field the user was typing in answers nothing.
  (The label summarizes the condition and the narrative its consequences,
  HIGOS8 1997 p.61; the buttons are verbs of three words at most, HIG7
  p.206; the message says what happens in the user's words, HIG7
  pp.310–311.) An adapter that merged `local` into its answer says so with
  `{ action: "replace", state, merged: true }`, which is adopted without
  asking. A host's request adopts as before (its `userActed` is
  informative); a host's request while the alert is up settles it (the
  alert closes). Unanswered when the page closes, the work stays listed as
  unsent, and the next boot asks again.
- **Later reconciles.** `reconcileClassicyState()` runs one again, when the
  remote copy may have changed under the page (a user signing in): it
  resolves true iff the state was replaced, never rejects, and concurrent
  calls share one run; a call made while Classicy retries an adapter waits
  for that retry, then runs in full. The desktop stays drawn meanwhile. An adopted state
  is a restart: the gate closes, the store is replaced and the desktop's
  subtree is keyed anew in one synchronous step, so the mounted tree never
  renders or runs an effect against the adopted state; the new tree's apps
  register again (their windows, icons, menus and shortcuts). Host apps
  inside the desktop lose their component state then; a host that wants to
  avoid it reconciles before it mounts the desktop after a sign-in. Edits
  made while a later reconcile runs are part of no snapshot yet, and a
  `replace` drops them.
- **`flushClassicyState()`** saves now: writes localStorage and hands each
  adapter the current snapshot, canceling the pending debounce (after a
  reconcile that runs), resolving true when every adapter took it (or had
  it); false when one failed or has no successful reconcile yet. For a host
  about to sign the user out or leave; it waits as long as the adapters do.
- **Special ▸ Reset PRAM**, when an adapter takes snapshots, says in its
  alert that the settings are cleared "on this computer and on every other
  computer that shares them" (a caution alert says what the action does in
  the user's words: HIG7 pp.195, 310–311; HIGOS8 1997 pp.62–63). On Reset it
  shows the wristwatch (HIG7 p.270), stops saving, removes the saved state,
  hands every such adapter a snapshot of a first session's state, a
  provider's `defaultState` seed included (so the backend's copy resets
  too, as Drive Setup's Initialize hands the file-system adapters the erased
  tree), waits for them for at most 5000 ms, then reloads; the boot after it
  skips its reconcile, once (`localStorage["classicyDesktopState:reset"]`),
  and sends its state. A second Reset meanwhile does nothing. With no
  adapter taking snapshots it reloads at once as before and marks nothing: a
  reconcile-only adapter's copy is read-only to Classicy, and comes back.
- **Servers.** Without a `window` nothing is scheduled or read: a store
  change sends nothing, `reconcileClassicyState()` resolves false without
  asking anyone, and `flushClassicyState()` resolves true.

The example app shows one (`example/src/stateSync/mockStateAdapter.ts`, the
shape of a production adapter: pushes deduplicated by hash, sent with
`keepalive` when under 60 KiB, since the Fetch standard caps in-flight
`keepalive` bodies at 64 KiB in all and fails a larger one, and the
account's copy winning in reconcile) against a mock backend its dev and
preview servers run (`example/mockStateServer.ts`, in memory): open it in two
browser profiles with the same `?stateSync=<account>`, and a theme or window
layout changed in one is there in the other after a reload.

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
    typography: { ui; uiSize; header; headerSize; body; bodySize; mono; monoSize; digital; digitalSize }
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
wallpaper, the core floor's measurements). `getThemeVars(theme,
drawnPackageId?)` returns the CSS custom-property map (`drawnPackageId`, the
package drawing the theme, completes its knobs from that package's defaults;
§8, "A theme drawn under another package"). Platinum's SCSS is importable via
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
sound packs and hooks that go with it. Classicy ships two, each its own npm
package, which the core neither imports nor exports: Platinum,
`@classicy/appearance-platinum` (`packages/appearance/platinum/` in the
repository), and System 7, `@classicy/appearance-system7`
(`packages/appearance/system7/`; "System 7", below). A host imports one or
both at its entry (`import '@classicy/appearance-platinum'`), and the desktop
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
| `foreignThemeDefaults` | Optional id of the built-in (`defaults` or a preset) whose measurements complete another package's theme while this package draws it; absent, `defaults`. System 7 names `system7-color` (§8, "A theme drawn under another package") |
| `knobs` / `options` | Tunable measurement families (`family → key → { label, min, max, default }`, values under `theme.measurements.<family>`, emitted as `--<family>-<key>`), and the zod schema `classicyKnobsToSchema(knobs)` builds from them |
| `layout` | `{ window.growBoxCorner, window.centering?, window.dragFeedback?, window.finderAlerts?, menuBar.placement, desktop.iconGridOrigin, scrollBar?, slider?, fileDialog?, fileBrowser? }`; read with `useClassicyAppearanceLayout()` / `getClassicyAppearanceLayout(packageId?)`, as CSS variables with `classicyLayoutVars(layout)`. See "Layout declarations" below |
| `assets`, `sounds` | Descriptive: register the package's art with the asset registries under its id (§5) and its sound packs with `registerClassicySoundPack` (§10) |
| `helpMenu` | `{ aboutTitle? }`: the standard Help menu's first item (Platinum "About Help", HIGOS8 Figure 4-2; System 7 "About Balloon Help…", HIGOS7 Figure 4-88; absent, "About Balloon Help…") |
| `apps` | `Record<appId, { name?, icon?, description? }>` (`ClassicyAppIdentityOverride`): display overrides per app; read with `useClassicyAppIdentity` / `resolveClassicyAppIdentity`. See "App display overrides" below |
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
`.mixed`), the Notification Manager's ◆ (`.classicyMenuItemCheck.classicyMenuItemDiamond`, §4.11), the pop-up and combo-box check (`.classicyPopUpMenuCheck.checked`),
the bevel button arrows (`.classicyBevelButtonArrowHorizontal`,
`.classicyBevelButtonArrowVertical`), the placard arrow
(`.classicyPlacardArrow`) and the file input's remove cross
(`.classicyFileInputRemoveGlyph`); the HyperCard tools palette's armed entry
(`role="button"`, `aria-pressed`, `.selected`; a toggle: pressing the armed
entry again disarms it) gets its " ✓" as `::after`
content on the aria-hidden `.classicyHyperCardPaletteEntryMark` after its
label. Platinum draws its checks and the ◆ as Charcoal 12's own bitmaps,
pixel art in `currentColor` (`_marks.scss`, the grid knob
`menu.markPixel`; from Mac OS 8.1 captures, story 0225-ci7: the bundled
Charcoal has neither glyph, so a font glyph fell back to whatever font the
browser found), on the title's baseline at the mark column's left edge
(a 9 × 8 check, a 7 × 7 diamond, the palette's check after a space). The
checkbox is HIGOS8 Figure 2-8 (p.28) pixel for pixel, as Mac OS 8.1
draws it at the default metrics (`_Checkbox.scss`, `_marks.scss`): the box
(a black frame; inside it a white top and left edge and a #888888 right and
bottom edge, the two corners where they meet in the #DDDDDD face; no shadow
outside; pressed, a #777777 face between #555555 and #999999 edges; dimmed,
a #888888 frame around the face alone), its bevel bands a
`window.borderSize` wide and running from the box's edges, so it follows
the editable `window.controlSize` and `window.borderSize` as the inset
shadows it replaced did, and its marks, fixed art on their own grid knob
`checkbox.pixel`, the Appearance Manager's own shaded bitmaps, not a font's:
the check (drawn from the box's inner corner over a 13 × 9 area that
reaches two pixels past the box's right side), the mixed dash and the X
(`mark="x"`), each at rest, pressed and dimmed as the figure draws them
(the figure prints its dimmed X only at another size; the dimmed X follows
its rule for the check and the dash, the black pixels alone in #888888).
The grays are the gray ramp, each with its core fallback. A click shows
no focus ring, as Mac OS 8 gives a checkbox no keyboard focus (HIGOS8
p.66); the browser's keyboard focus (`:focus-visible`) draws the theme's
outline two grid pixels out, clear of the check. The Mac OS 8.1 captures are
committed in `packages/appearance/platinum/resources/screenshots/mac-os-8.1/` (never
published): `platinum-81-appmenu-notification.png`,
`platinum-81-finder-view-menu.png`, `platinum-81-popup-font.png` and
`platinum-81-finder-preferences.png` (the checkbox). It
uses the font's – ▸ ▾ ✕ and
writes them as escapes with `string.unquote('"\\2013"')`, because Sass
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
- **Quit** items stay a plain "Quit", and HyperCard's window keeps the default
  proxy icon.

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
  `appSwitcherAppsFrom(apps, overrides?, { frontAppId?, notifiedAppIds? }?)`
  (`ClassicyAppSwitcherOptions`; §4.11; in alphabetical order of the names
  shown, which the Application Switcher's palette and chord share, §4.12);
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
  runs `withClassicyAppIdentityAboutItem`. It finds the item only by its exact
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

#### Icon dimming

A package's optional `iconDimming` declares how it dims an icon, per pixel;
the core draws the result on a canvas (`ClassicyIconDimming.ts`). Two
surfaces read it: `hiddenApp`, a hidden application's icon in the
Application menu (HIG7 p.127), and `disabledItem`, the icon of a
`ClassicyTree` row that cannot be chosen (a `disabled` node: the files a
Save box dims). Each is optional, in `variants` too. A rule is data,
validated at registration:

```ts
iconDimming: {
    hiddenApp: {
        blend: { color: '#FFFFFF', amount: 0.5 }, // each channel halfway to white, rounded down (depth: 16 blends c * 257 and keeps the high byte)
        bits: 4,                                  // keep 4 bits per channel, widened by repeating them (0x7 -> 0x77)
        palette: ['#FFFFFF', '#FFFFCC', /* … */], // then the nearest entry over all three channels (ties: the earlier)
    },
    variants: { bw: { hiddenApp: null } },        // under a theme's assetVariant; null: no rule
}
```

Only `blend` is required; its `depth` defaults to 8, `bits` to 8 and
`palette` to none. With `depth: 16` the blend is made on 16-bit components,
as QuickDraw's `RGBColor` holds them: each channel widened to `c * 257`,
moved, rounded down, and its high byte kept (halfway to white, the high byte
of `(c * 257 + 65535) / 2`: 0x44 to 0xA2 and 0xCC to 0xE6, where 8 bits give
0xA1 and 0xE5). A
pixel's alpha is never changed, so the icon keeps its mask. The dimmed image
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

System 7 declares the same `hiddenApp` rule for 7.5.5 and again for
`disabledItem` (`system7IconDimming.ts`; `color-dialog-standardfile-save.png`:
SimpleText's dimmed icon, every pixel; null in 1-bit, where its stylesheet's
checker dims the icon, `:where(.classicyTreeNodeLabelHolder).disabled
.classicyTreeNodeIcon:not(.classicyIconDimmedImage)`): blend halfway to
white, 4 bits, the Macintosh 8-bit system palette (the 6x6x6 cube, then the
red, green, blue and gray ramps). It reproduces 7.5.5's dimmed Finder icon
pixel for pixel, and 8.1's dimmed Stickies icon on Infinite Mac's Quadra
650, which draws at that lower depth. Platinum declares Mac OS 8.5's rule at
true color (`platinumIconDimming.ts`, the 8.5 audit's M10): halfway to
white on 16-bit components (`depth: 16`), no bits step, no palette, which
draws every pixel of the Apple menu's title dimmed under an alert in 8.5
and in 8.1 on Infinite Mac's Power Macintosh 9500 (`platinumIconDimming.test.ts`,
`resources/screenshots/mac-os-8.5/platinum-85-apple-title{,-dimmed}.png`,
`mac-os-8.1/platinum-81-9500-apple-title{,-dimmed}.png`; the hidden
Stickies icon of `platinum-85-appmenu-hidden-app.png` draws the rule's
outputs too, #7F7F7F, #FFFF7F, #FFE6CC, #E6CCB3 and #D5D5D5, none of them
a palette color); its stylesheet's
fallback opacity, 0.42, puts black at the rule's #7F7F7F on the menu's
#DDDDDD in Chromium and Firefox. System 7's `bw` variant declares none:
1-bit dims through the 50% checker. Components draw an icon dimmed with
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
| ComboBox | `div.classicyComboBox` | disabled | open `{ input }` (typing, an arrow key, the arrow button), change `{ value, input }` (a pick from the list), close `{ input }` |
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
| Window | `div.classicyWindow` | collapsed, active, inactive, dragging (active: a modal or the front window; dragging: the store's `moving`) | focus `{ input }` (became focused); collapse/expand `{ input }`, or `{ all: true, input }` once for an Option-click collapse-all; zoom `{ zoomed, input, cause }`; close `{ input }`; dragStart/change `{ kind: "move" \| "resize" }` and dragEnd `{ kind, lost }` (pointer only) |
| Alert | `div.classicyAlert` (the body inside the alert's window) | none | open (once per mount); close `{ buttonId, input }` (the button that dismissed it: click, Return, Escape, ⌘.) |
| Menu | the menu's root `<ul>` (its classes come from `navClass`; a submenu is its own Menu) | none | open/close `{ itemId, input }` when its open submenu changes |
| MenuItem | `li.classicyMenuItem` | disabled, open | press `{ itemId, input }` (a leaf chosen: click or Return), release `{ itemId, input, lost: false, canceled: false }` (that leaf's flash ends), open `{ itemId, input }` (a submenu opened by click or Return), focus `{ itemId, input }`, blur `{ itemId, input }` |
| DesktopIcon | `div.classicyDesktopIcon` | selected, open, dragging | select `{ input }` (a press or click on the icon; the desktop's arrow keys, Tab and type-ahead), open `{ input }` (double-click, Enter/Space), dragStart/dragEnd (pointer only): dragStart with no detail and dragEnd `{ lost }` for a positional drag, `{ kind: "file", … }` for a Finder outline drag (below) |
| Icon | `div.classicyIcon` | dragging, selected | select `{ selected }` (a click toggle), open `{ input }` (double-click, Enter/Space; only with an open action), dragStart/dragEnd (pointer only): dragStart with no detail and dragEnd `{ lost }` for a positional drag, `{ kind: "file", … }` for a Finder outline drag (below) |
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
  or a key press that selects it (the desktop's arrow keys, Tab and type-ahead,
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
  `sound.pack: "system7"` and the optional knobs `menuBar.bandBorders: 9`
  (a 20-row band at its 11-pixel control size, following the Metrics tab)
  and `uiText.smallFontSize: 9` (9 px small text, System 7's small size;
  "Package knob families"). Layout: grow box bottom right, menu bar on the
  screen, icon grid from the top right, and `window.centering:
  "wholePixel"`, so a centered alert or dialog lands on whole pixels (as
  Platinum's does).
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
  opacity; Platinum declares Mac OS 8.5's 16-bit blend instead, its
  fallback 0.42 opacity); list rows are white, 18 px apart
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
   JavaScript as well as CSS, the optional `window.centering`, and the
   optional `scrollBar`, `patternOrigin` and `slider` groups, which declare
   behavior rather than arrangement. The groups and each of their keys are
   optional, so a package that leaves one out keeps the core's behavior;
   Platinum declares only `slider` and `scrollBar.listFitsBars`.

| Key | Values (Platinum's first) | Drives |
|---|---|---|
| `window.centering` (optional) | `wholePixel`, `exact` | where `ClassicyWindow` puts a window opened at a symbolic `"center"` (an alert, a dialog), on first paint and on each re-center as its content resizes (`resolvePosition(pos, size, menuBarHeight?, centering?)`), and whether windows keep to whole device pixels. `wholePixel` (Platinum and System 7 declare it): rounded with `Math.round`, a content-sized window's height and width rounded up to whole device pixels (its contents' `min-height`/`min-width` take the fraction) and every window shifted onto the device grid under a container at a fractional page offset (`--classicy-window-snap-x`/`-y`, read as margins; `useClassicyWholePixelWindow`), so one-pixel lines and bitmap text stay crisp in Chromium and Firefox at 1x and 2x. `exact` (the default): half the free space, on a half pixel when that space is odd, which a browser may resample. Mac OS's own places (`"alert"`, `"finderAlert"`, `"standardFile"`) are whole pixels across whatever this says; numeric positions are never rounded |
| `window.dragFeedback` (optional) | `outline`, `live` | how a window move and resize show themselves while the button is down (`useClassicyWindowDragFeedback`, `ClassicyWindowDragFeedback.ts`; a host's `ClassicyDesktop` `windowDragFeedback` wins). `outline` (Platinum and System 7): the window stays drawn where it is, an outline the package draws follows the pointer, and the window moves or takes its size at the release (§4.1, "Dragging, the desktop's box and the keyboard"). `live` (the default, so a package that declares nothing is unchanged): the window follows the pointer, drawn by the package's `.dragging` and `.classicyWindowResizing` rules |
| `window.finderAlerts` (optional) | `alertPosition`, `finderPosition`, `finderMovable` | where and how the Finder's own alerts open (`ClassicyAlert` with `position="finderAlert"`: Empty Trash, Reset PRAM, the saved-settings choice, a `Desktop.errorDialog` with `finder: true`). `alertPosition` (the default; System 7: 7.5.3's Finder alert, 114 px tall, sits at y 89 on a 640×480 screen, the bar's 20 and a fifth of the 346 left): the alert position, as every alert. `finderPosition` (the Mac OS 8.1 Finder's 104 px fixed alert sits at y 87, 123 and 159 on 640×480, 832×624 and 1024×768 screens): a quarter of the height the alert leaves, less 28 px (`initialPosition`'s `"finderAlert"`). `finderMovable` (Platinum: the Mac OS 8.5 Finder's): there, as a movable alert box (`movable` forced, its red title bar holding no title, `title` ignored; an errorDialog's title stays the alert's heading), its content where 8.1's fixed box was and its 21-row title bar and line above it: 374 × 125 at (133, 66), (229, 102) and (325, 138) on those screens. Under a movable alert box the menu bar dims the Apple menu and Help's items but the balloon toggle and leaves the Application menu enabled (8.5 observed) |
| `window.growBoxCorner` | `bottom-right`, `bottom-left`, `top-right`, `top-left` | the grow box's corner (base CSS keyed on `[data-classicy-grow-box]`, the grip's two drawn edges included, which stay on its content side) and which corner a resize drag keeps fixed (`computeClassicyWindowResize`, below) |
| `menuBar.placement` | `screen`, `window` | `screen`: the one menu bar across the top. `window`: the screen bar renders nothing (it stays mounted and still dispatches and registers keyboard equivalents), and each window with an `appMenu` draws it in a `ClassicyWindowMenuBar` under its title bar |
| `desktop.iconGridOrigin` | `top-right`, `top-left`, `bottom-right`, `bottom-left` | the corner desktop icons are laid out from, by Clean Up (`ClassicyDesktopIconCleanup`) and when an icon is added, in the room windows open in (`classicyWindowRoom`: the desktop's box cut only where the page cannot be scrolled to it, so a desktop below the fold of a page that scrolls lays its icons out as in view and a desktop larger than a browser window that hides the rest lays them out in the part that shows; a room smaller than one cell gives way to the desktop's box). Switching packages does not move existing icons; the next Clean Up does. When the desktop mounts, whenever its box resizes and whenever the browser window does, it dispatches `ClassicyDesktopIconBringIntoView`: an icon whose middle that room does not show moves to the nearest free cell of the grid (with none free it stays where it is, never on another's place), and its stored location with it, so it stays there when the desktop grows back |
| `fileDialog.navigation` (optional) | `tree`, `flat` | how `ClassicyFileDialog` browses. `tree` (the default, Mac OS 8): folders expand in place under disclosure triangles. `flat` (System 7.5's Standard File): the list shows one folder's contents, every row by its small icon (an entry's own, else the generic folder's or document's), a folder row is selectable and entered by a double-click or Open (a folder row with no icon of its own draws the package's `fileDialogFolderIcon` system art, else the folder icon), Save saves into the folder shown (while a folder is selected its default button reads Open and, like Enter, enters it; focusing or typing in the name field deselects the list, so Enter saves), New Folder enters the new folder, and the pop-up (`aria-label` "Folder") lists the folder's path upward, each level by its small icon, then the other volumes |
| `fileDialog.frame` (optional) | `movable`, `fixed` | how `ClassicyFileDialog` (Open and Save) is framed. `movable` (the default, Mac OS 8, HIGOS8 p.59): a movable modal window with a title bar. `fixed` (System 7, `*-755-dialog-standardfile-layout.png`): a fixed modal dialog box (`movable={false}`: the double frame, no title bar, `classicyWindowModalFixed`) |
| `fileBrowser.listColumnTitles` (optional) | `inList`, `aboveList` | where `ClassicyFileBrowser`'s list view (the Finder's) draws its column titles (`ClassicyTable`'s `headerPlacement`). `inList` (the default, Mac OS 8): the list's first row, pinned while it scrolls, beside the vertical bar. `aboveList` (System 7, HIG p.218, `*-755-finder-list-row-selected.png`): above the list's scrolling region, in its window's scroll area's head (`classicyScrollAreaHead`, the window's full width, over the vertical bar's column, scrolled sideways with the rows), so the vertical bar starts under them; the titles drawn there are a copy (`classicyTableDetachedHeader`, `aria-hidden`, its columns sized from the list's), while the list keeps its own header row for assistive technology, laid out with no height (`classicyTableHeaderHidden`); the window's header, when it has one, is marked `classicyWindowHeaderAboveHead` meanwhile, so a package can move its bottom rule under the titles |
| `applicationSwitcher.palette` (optional) | `tearOff`, `none` | whether the Application menu tears off into the Application Switcher's palette (§4.12). `tearOff` (the default, Mac OS 8.5): dragging past the menu's bottom tears it off, and the palette is drawn while it is open. `none` (System 7, whose 7.5 had no palette): no tear-off, and the palette is not drawn, its open state and position kept for a package that draws it. The keyboard chord works under both |
| `fileDialog.kind` (optional) | `standardFile`, `navigation` | which file dialog `ClassicyFileDialog` is. `standardFile` (the default): the Standard File box `frame`, `navigation` and `saveName` describe. `navigation` (Platinum; Mac OS 8.5's Navigation Services 1.1, NavSvcs, observed on Infinite Mac; those three keys are then ignored): a movable, resizable window (8.5's grip, three diagonal lines in the face, `navGrip` art; never smaller than its default size, `fileDialog.width` × `height`, or `saveWidth` × `saveHeight`, 429 × 287 and 429 × 293 across the frame), its title "Open: <app>" or "Save: <app>" (the app's name as the package shows it; `title` overrides), framed as 8.5's (a 20-row title bar, `navDialog.titleBarHeight`, the face #DDDDDD in a two-pixel bevel), a Save with more than one format a Format row (`navDialog.formatRowHeight`) taller, its default and least size alike, the list keeping its height, opening where the application's dialog of that kind was left, at its size, if that rect shows whole, else centered under the menu bar (`initialPosition`'s `"navigation"`: Save at (105, 103) on 640×480, Open at (105, 106)). It remembers per application and kind (Open apart from Save) its rect, the volume and folder shown, the row selected and the list's sort, in `Desktop.fileDialogs` (`ClassicyDesktopFileDialogRemember`, written as it closes; `ClassicyFileDialogMemory.internal.ts`), normalized on load (a `migrateClassicyState` step) and on every read (`normalizeClassicyFileDialogs`: places, Favorites and Recent of the wrong shape are dropped, never thrown on). Its parts, placed by the `navDialog` knobs from the content box (ClassicyNavigationDialog.scss): an unlabeled Location pop-up (the folder shown, checked, each enclosing folder up to its volume, then the Desktop, each by its small icon; every pop-up in the dialog 8.5's 20 rows, `navDialog.locationHeight`); Shortcuts (Desktop ⌃D, Network and Connect to Server… dimmed, since Classicy's volumes have no network, a divider, the volumes, a divider, Eject Disk dimmed), Favorites (Add to Favorites, Remove From Favorites…, which opens a dialog to remove a favorite, as NavSvcs.6 has it, then the favorites) and Recent (the documents opened, then a divider and the folders saved into, each newest first and ten at most, NavSvcs.6; dimmed while empty) bevel buttons with 8.5's art (`navShortcuts`, `navFavorites`, `navRecent` or `navRecentDimmed`); the list (`ClassicyNavigationBrowser.internal.tsx`): a header of Name and Date Modified (clicking one sorts by it; the sort-order button at its right end reverses), the sorted column shaded, 20 px rows, a vertical bar always drawn, a selected name inverted, Open's folders disclosing in place under triangles (Control-Right, Control-Left), Save showing one folder (a folder selected makes its default button Open, which enters it), Date Modified in the widest form its column holds ("Wednesday, July 16, 1997, 9:05 AM" down to "7/16/97"; "Today", "Yesterday"); Open selects the first row of a folder it shows (or the row it was left on), Save none, and Down with nothing selected picks the last row; under the list Save's Name: field (focused, its name selected) and New with its folder glyph (`navNewFolder`), its Format: pop-up a row lower when it has formats, or Open's Show: pop-up, then the `message` line; the divider; Help (dimmed without `onHelpFunc`), Cancel and the ringed default button. Keys (NavSvcs.7; 8.5's Command chords on Control or Option): Tab and Shift-Tab between the dialog's two focus items, Save's name field and list, Open's list and Show pop-up (the list ringed 2 px #6666CC while it has the keyboard; from any other control Tab goes to the first, Shift-Tab to the last), Control-Up the enclosing folder (selecting the folder left), Control-Down into the selected folder (Open only, as 8.5's Save did nothing), Control-D or Shift-Control-Up the Desktop, Control-A every document the list shows (Open, `selectionMode` `multi`; Shift-arrows extend), Control-O Open, Control-S Save, Option-N New Folder (Save), Option-Left and Option-Right back and forward, Page Up and Page Down a screen of the list without moving the selection, Home, End, type-select, Return and Escape. New Folder is 8.5's 251 × 124 dialog centered on the file dialog (`navDialog.newFolderWidth`, `newFolderHeight`: its window's size and least size, the field `nameFieldWidth` × `nameFieldHeight` under the prompt, the buttons `buttonHeight` tall `buttonBottom` and `buttonRightInset` in, framed as the file dialog), and when it closes, created or cancelled, the keyboard goes back to what held it in the file dialog (else the name field, else the list) |
| `fileDialog.saveName` (optional) | `plain`, `selected` | how the Save box opens. `plain` (the default, Mac OS 8): the modal focuses its first control. `selected` (System 7.5, `*-dialog-standardfile-save.png`): the name field is the modal's first focus (`initialFocusRef`) and, once it shows the default name, takes focus with the whole name selected (the field's `selected` state, which System 7 draws as TextEdit's whole-line highlight) |
| `slider.thumbDrag` (optional) | `live`, `onRelease` | how a `ClassicySlider` drawn with a `ghost` drags. `live` (the default): the indicator follows the pointer and the value changes as it goes, the ghost with it. `onRelease` (Platinum, HIGOS8 p.34, Figure 2-17, "a slider with a downward pointing indicator shadowed by a ghost indicator"): the indicator stays where it was while the ghost follows the pointer, and the value changes once, when the button comes up (`onChangeFunc`, then `onCommitFunc`); a lost pointer stream drops the ghost's value. A slider without a ghost drags live under either, the HIG's "live feedback" (p.35); the keyboard and the wheel are unaffected; touch stays the browser's live drag, even under `onRelease` |
| `scrollBar.fitsBars` (optional) | `hidden`, `shown` | whether bars stay while the content fits. `hidden` (Mac OS 8's document windows): a window draws its bars only while its content overflows (or it has a placard), and a `ClassicyListBox` its vertical bar only while its rows do, unless `listFitsBars` (below) keeps a list's (Platinum does, as 8.1's lists keep theirs). `shown` (System 7, HIG p.160, "If the document is no larger than the window, the scroll bars are inactive"): a document window always draws both bars, and a list box (`ClassicyListBox`, Standard File's list) its vertical bar, in the `fits` state (no thumb) while their axis fits. It is the default of `ClassicyWindow`'s `fitsScrollBars` for a resizable, non-utility window; a window with no size box or a utility window keeps the `hidden` rule, and a window passing `fitsScrollBars={false}` (Movie Player, Picture Viewer, a HyperCard card) does too. Lists read it through `useClassicyFitsBarPolicy(keep?)` (`"always"` or `"auto"`), windows through `useClassicyFitsScrollBars()` |
| `scrollBar.listFitsBars` (optional) | `hidden`, `shown` | `fitsBars` for a list alone (`ClassicyListBox`, Standard File's list), the windows left as `fitsBars` says; defaults to `fitsBars`. `shown` (Platinum): a list keeps its vertical bar, in the `fits` state, while its rows fit, as Mac OS 8.1's List Manager lists do (Easy Open's, Standard File's, the Chooser's, Find File's path pane: `resources/screenshots/easy-open/81-standard-file-list.png`), while its document windows draw no bar their content does not need. `useClassicyFitsBarPolicy` reads it |
| `scrollBar.thumbDrag` (optional) | `live`, `onRelease` | how a `ClassicyScrollArea` thumb drag scrolls. `live` (Mac OS 8): the content follows the thumb. `onRelease` (System 7, HIG p.165): the thumb stays put and a drag outline (`data-classicy-part="scroll-drag-outline"`, `.classicyScrollBarDragOutline`, the thumb's length, which the package draws) follows the pointer; the content scrolls when the button comes up. While the pointer is more than the theme variable `--scroll-bar-snap-back` (px; System 7's knob `scrollBar.snapBack`, 24; a theme that does not emit it gets the bar's own thickness across, "the width of the scroll box") past the bar's own pixels on any side (its box grown by that much, the right and bottom edges counted out, as QuickDraw's `PtInRect`), the outline sits back over the thumb, and a release there scrolls nothing. Escape or a lost pointer stream cancels the drag, scrolling nothing; while the outline is held, the keys and the wheel are swallowed, so the content never moves under it (Mac OS tracked the mouse alone). Arrows, the track, and the keys and wheel outside a drag are unaffected |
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
| Menu bar (`.classicyDesktopMenu`) | `[data-classicy-part]` `apple` 10, `app` 20, `help` 30, `extensions` 40, `clock` 50, `switcher-grip` 59, `switcher` 60 | `extensions` carries `margin-left: auto`, which pushes the right-hand cluster over. A title with balloon help is wrapped in an anchor; that anchor is the flex item, ordered by the part it wraps (`:has()`), and sized by its title. Window menu bars use the same rules |
| Tabs (`.classicyTabContainer`, a flex column) | `.classicyTabButtonsRow` (strip), `.classicyTabsHolder` (panel) | `stripPosition="bottom"` (`.classicyTabStripBottom`) moves the strip below with `order: 1` and moves its 1 px overhang to the top edge |
| Disclosure header (`.classicyDisclosureHeader`) | the triangle, then `.classicyControlLabelHolder` | `labelPosition="left"` (`.classicyDisclosureLabelLeft`) sets the label's `order: -1` |

**Window menu bars.** With `menuBar.placement: "window"`, `ClassicyWindow`
renders a `ClassicyWindowMenuBar` (root `.classicyWindowMenuBar`,
`data-classicy-part="window-menu-bar"`) with the window's `appMenu` directly
under the title bar. Utility windows, modals, collapsed windows and windows
with an empty `appMenu` get none. It has its own `ClassicyMenuProvider`:
menus stick as the screen bar's do and close on a selection, a re-click of
the open title, a mouse-down outside the bar
(`useClassicyMenuCloseOnOutsideMouseDown`), or the 15 s idle timeout. Another
window's bar counts as outside, so only one window's menu is open at a time.
A switch to window placement closes any menu open on the screen bar. Its
height is `--classicy-window-menu-bar-height` when a host or package sets it
(it inherits), else `control size × 1.75`, and the window's contents shrink
by it. While it draws the bar, the window root carries
`classicyWindowWithMenuBar`, which keys that sizing; a separate
`:has(> .classicyWindowMenuBar)` rule repeats it, so a browser without
`:has()` still fits the window together. Limits of this placement: the Apple, Help
and App Switcher menus, the clock and menu bar extensions have no home in a
window bar and are not shown. A `ClassicyMenuBarExtension` renders nothing
while the placement is `window` and reappears in the screen bar's new
extensions region when it returns to `screen`. It follows the package
layout only: a bar forced to `placement="screen"` under a window-placement
package is not re-queried. The headless screen bar reserves no band: in
window placement `ClassicyDesktop` sets `--menu-bar-height: 0px` on its root
(`classicyLayoutThemeVars(layout)`, spread after the theme's variables and
before the host's `style`, which still wins), so windows are placed, zoomed,
dragged and resized up to the screen's top edge. In screen placement the
band is the theme's `--menu-bar-height` (20 px under Platinum and System 7,
whose themes set the optional knob `menuBar.bandBorders`; 30 px, the
control size × 2.5, for a theme with neither band knob).

`ClassicyDesktopMenuBar`'s `placement` prop affects only that bar; windows
follow the package layout, never the prop. `placement="window"` under
Platinum makes the screen bar headless while no window draws a bar, so no
menus are on screen (keyboard equivalents still fire). `placement="screen"`
under a window-placement package draws the screen bar and, in each window
with an `appMenu`, a window bar as well.

**`computeClassicyWindowResize(corner, rect, pointer, chrome, fudge?,
minimum?, floor?, smallest?)`** → `{ size: [w, h], position: [left, top] }`. Pure; the
size and position for a resize drag whose grow box is in `corner`. The
corner opposite the grow box is the anchor: the size is the pointer's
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
- `floor` (`[x, y]`, default `[0, 0]`): the lowest left/top the moved edge
  may take; past it the size shrinks so the edge stops at the floor.
  `ClassicyWindow` passes its viewport floor, `windowViewportFloor`
  (`[0, menuBarHeight]`: the screen's left edge and the menu bar's
  underside, where `menuBarHeight` is the desktop root's live
  `--menu-bar-height`, 30 px under Platinum and 0 under window placement,
  read once per theme and menu-bar placement). It is module-private to
  `ClassicyWindow.tsx` and shared there with `clampWindowPositionToViewport`,
  which places an opening window above it, so a theme whose menu bar is not
  30 px still releases a top-edge resize exactly where it stopped. The
  gesture measures in the viewport and the floor counts from the desktop's
  corner (`classicyContainingBlockOrigin`), so a desktop embedded in its
  page resizes the same. A move is not held to this floor: a window may be
  dragged under the menu bar ("Dragging, the desktop's box and the
  keyboard", §4.1).

`bottom-right` moves no edge and ignores both limits. `smallest` (`[w, h]`,
default `[0, 0]`) is the least size the window can be used at
(`classicyWindowSmallestSize`, which `ClassicyWindow` measures at the
press): every corner's size is at least it, on both axes, and unlike
`minimum` it is the returned size itself, so the size stored is usable; it
beats `floor` as `minimum` does (the moved edge then stops where the
smallest size puts it). On every axis the pointer past the anchor gives the
smallest size (`fudge` alone with none given), never the distance the other
way: the window stops at its smallest, as 8.1's GrowWindow outline does. `ClassicyWindow` holds the
pointer it passes to the desktop's box (`classicyPointWithinDesktop`), so
the grow box stops at the desktop's corner. `ClassicyWindow` writes `size` as the window's width
and height during the drag and, for any other corner, `position` as its
left and top.

Types: `ClassicyWindowRect` is the `rect` argument (`{ left, top, right,
bottom }`, viewport pixels, frame included); `ClassicyWindowResizeResult` is
the return value (`{ size, position }`, both `[number, number]`).

**Icon grid.** Clean Up walks the grid one grid step at a time: the icon
cell plus its padding (`cell + padding` from `classicyDesktopIconMetrics`,
computed from the theme as `--desktop-icon-cell` and `--desktop-icon-padding`
are: `iconSize × 2 + iconSize / 4`, on both axes), down each
column from the origin's edge, then to the next column. Every counted column
fits the viewport, and a bottom origin also keeps its last row clear of the
menu bar, so no cleaned-up icon lands off-screen. In a viewport too short
for even one row below that band, a bottom origin's one row is clamped to
the top origins' first-row height (`4 × padding`).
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
all three keys flipped. Its seven `Mirrored` stories (`desktop-window`,
`dialogs-alert`, where a second one, `MirroredOverWindowMenuBar`, shows an
alert over a window drawing its own, dimmed, menu bar, `desktop-desktop`,
`desktop-menubar`, `controls-tabs`, `controls-disclosure`) are rendered
with `mirroredParameters`, from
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
file, imports it, selects it). A load error shows a stop alert with the
reason; a theme for a package that is not installed is refused this way
before anything is dispatched. A theme for another *installed* package
switches to that package first (`ClassicyDesktopChangeAppearancePackage`),
then imports, so the active theme and the active look agree. That switch is
the panel's: a programmatic `ClassicyDesktopImportTheme` leaves `packageId`
alone. Helpers live in `ClassicyThemeFile.ts`; the schema in
`ClassicyThemeSchema.ts`.

File format — a versioned envelope, saved as `<theme-name>.classicy-theme.json`:

```json
{ "format": "classicy-theme", "version": 2, "theme": { "id": "azul", "name": "Azul", "color": {…}, … } }
```

- The version is the **theme format** (`CLASSICY_THEME_FILE_VERSION`, 2:
  every package draws the Highlight Color). A version 1 file still loads,
  its theme read in format 2: a Platinum theme whose Highlight is exactly
  0xAAAAAA, the value every Platinum preset held while Platinum drew no
  Highlight, takes its accent's highlight, `color.theme[1]` (the value the
  presets now hold), so its selection keeps the look it had. A version 2
  file keeps its Highlight, 0xAAAAAA (the Aluminum crayon) included. A
  build before version 2 refuses a version 2 file as made by a newer
  Classicy.
- Loading also accepts a **bare theme object** (no envelope), e.g. an entry
  copied from the `presets` of `packages/appearance/platinum/src/platinum.json`;
  it carries no version and is read as the current format. A `format` other than `"classicy-theme"`, a
  missing version, or a version other than `1` or `2` is rejected (a higher version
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
    compactClassicyThemeFile, // (theme) => the same file as compact JSON (what a theme link carries)
    downloadClassicyTheme,    // (theme) => { ok: true } | { ok: false, error } — round-trip checked first
    parseClassicyThemeFile,   // (text, source = "file" | "link") => { ok: true, theme } | { ok: false, error }; source names it in errors
    CLASSICY_THEME_FILE_MAX_LENGTH, // 256 * 1024: longer text is refused unread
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
  active package's presets included); then it is named as the Mac OS 8.1
  Finder names a duplicate (Mac OS 9 Help, "Duplicating items in the
  Finder": "with the word 'copy' at the end"; the numbering observed in
  8.1 on Infinite Mac in the story's re-review): `" copy"` on the name,
  then `" copy 1"`, `" copy 2"`, … while that is taken too (`"Azul"` →
  `"Azul copy"` → `"Azul copy 1"`). A copy of a copy continues the
  numbering: a name ending in `" copy"` or `" copy <n>"` (any case) loses
  that suffix first, so with `"zed"` and `"zed copy"` to `"zed copy 3"`
  taken, `"zed copy 1"` imports as `"zed copy 4"` and `"zed copy"` then as
  `"zed copy 5"` (the Finder's own results), never `"… copy copy"`. Any
  other number the name ends with is part of the name and never counted up
  (`"System 7"` → `"System 7 copy"`). The name, never the suffix, is
  shortened to keep within 64 characters.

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

### Theme links (share by link)

A theme travels as a link: the theme file above, in the page address's
fragment (`ClassicyThemeLink.ts`, story 0232-tj2).

```
https://host/page#classicy-theme=<base64url(deflate(theme file JSON))>
```

- **Format.** The payload is the file Save Theme… writes
  (`compactClassicyThemeFile`: the same envelope and theme, without the
  indentation), UTF-8, raw DEFLATE at level 9 (fflate's `deflateSync`, not
  `CompressionStream`, which Safari 16.2 lacks), then unpadded base64url, so
  it needs no escaping; a padded payload is read too, and so is a key whose
  `=` a messenger percent-encoded (`#classicy-theme%3D…`, escapes in the
  payload decoded too). A fragment is never
  sent to the server. Platinum's themes make payloads of about 3,000
  characters and System 7's about 4,200 (each structural knob family on
  the core floor lengthens every link); `CLASSICY_THEME_LINK_MAX_LENGTH`
  (8192) caps them both ways: a longer theme is refused a link ("Save it as
  a file instead."), and a longer fragment is refused unread. The codec
  (`ClassicyThemeLinkCodec.internal.ts`, which imports only fflate) loads on
  first use with `import()`, a lazy chunk in the ES build (fflate is its own
  lazy chunk, `fflate-[hash].js`, by `chunkFileNames` in `vite.config.ts`,
  shared with the PDF viewer's worker source), so neither reaches the entry.
- **Making one.** `createClassicyThemeLink(theme, href = location.href)`
  resolves to `{ ok: true, url, payload }` (the address with its fragment
  replaced) or `{ ok: false, error }`: the theme is read back first, as
  `downloadClassicyTheme` does, so a theme that could not be opened (its
  package not installed) gets no link. `classicyThemeLinkUrl(payload,
  href?)` builds the address for a payload. The Themes tab's **Copy Theme
  Link** copies the active theme's link to the clipboard (the Clipboard API,
  else the `copy` command on a temporary read-only text field whose
  contents are selected first, the standard technique, since Safari copies
  only a selection; focus goes back to the button), then says "The link to
  “<name>” is on the clipboard." in a status line
  (`classicyAppearanceManagerThemeLinkStatus`, `--layout-item-gap` above
  the checkboxes while it says something); a failure shows the tab's stop
  alert. The
  link is made ahead, whenever the active theme changes, so the click writes
  the clipboard while Safari still counts it as the user's gesture, and the
  address is read at the click. The button shows only while a mounted
  desktop has `themeLinks` on (a link to a page that ignores it would open
  nothing).
- **Reading one.** `readClassicyThemeLink(hash)` (`location.hash`, with or
  without `#`) resolves to `null` when the fragment is not a theme link
  (`classicyThemeLinkPayload(hash)` is `null`), else to what
  `parseClassicyThemeFile(text, "link")` gives for the decoded text: the
  schema, the installed-package check and the wallpaper rules of Load
  Theme…, with errors naming a link (`This theme link was made by a newer
  version of Classicy …`). Before that it refuses a payload over the cap
  ("This theme link is too long to open."), one that is not base64url, raw
  DEFLATE and UTF-8, JSON or a theme file ("This link is damaged: it does
  not hold a theme."), and one that inflates past
  `CLASSICY_THEME_FILE_MAX_LENGTH` (256 K; "This theme link holds more than
  a theme."). The payload cap bounds the inflate (about 6 KB of DEFLATE, at
  most about 6 MB).
- **Opening one: `ClassicyDesktop`'s `themeLinks`** (and `Classicy`'s),
  **off by default**, since the host decides whether its addresses import
  themes; the example app and Storybook's desktop decorator turn it on. On
  mount and on every `hashchange` the desktop reads the page's link
  (`ClassicyThemeLinkImport.internal.tsx`) and shows, in its dialog
  overlay, once no boot screen covers the desktop (below):
  1. a stop alert, "The theme in this link could not be added.", with the
     reason, for a link that cannot be opened (oversized, damaged, invalid
     settings, an uninstalled package). The reason is shown without control
     or format characters, like the name below, since it can quote the
     link's package id or setting names. While it shows, a change to the
     package registry reads the link again, so a package a host registers
     late (Storybook imports System 7 only once chosen) still opens it;
  2. else a caution alert, "Add the theme “<name>” from this link?", naming
     its appearance and whether adding it switches to another one, with
     **Cancel the default** (HIGOS8 p.63 makes a caution alert's go-ahead
     button the default; p.23 allows Cancel when going ahead is at all
     risky, and accepting untrusted input the user never asked for is). The
     buttons keep their places, Cancel left of Add Theme, with the ring on
     Cancel: HIGOS8 p.72 ("The default button is not necessarily the button
     in the lower-right corner … If this choice was 'Cancel', for example,
     the default button would be on the left side of the dialog box") and
     HIG7 p.196 (the action button lower right, Cancel to its left, so the
     buttons do not move with the default). The name is shown without
     control or format characters (`\p{Cc}`, `\p{Cf}`: bidi overrides,
     zero-width characters). Nothing is dispatched before **Add Theme**. A
     link the user cancels is not asked about again during that page load
     (the same payload arriving again is dropped quietly, and taken out of
     the address);
  3. for a theme whose `desktop.backgroundImage` is an http(s) URL
     (`classicyThemeLinkRemoteWallpaperHost`; a registered wallpaper reads
     back as its filename, so any URL left is remote), a second caution
     alert, "Use the desktop picture from <host>?" (the host in its ASCII
     form), with **Don’t Use the default**: until **Use Picture** the URL is
     neither shown nor stored, so a link never makes the browser fetch it
     unasked. Don’t Use (or Escape) imports the theme with no picture (`""`,
     its color);
  4. the import itself, as Load Theme… does it: a theme of another
     installed package dispatches `ClassicyDesktopChangeAppearancePackage`
     first, then `ClassicyDesktopImportTheme` adds it as a new custom theme
     (the reducer validates it again and names it apart, above) and makes it
     current.

  **No alert shows while a boot screen covers the desktop** (the pre-boot
  screen until power-on, the startup screen while it runs): one there would
  take the focus, and the keystrokes meant for the boot screen. The link is
  read and held meanwhile and stays in the address. The boot screens say
  they cover the desktop with `useClassicyBootScreenActive(covering)`
  (`Boot/ClassicyBootScreenActive.ts`; `useClassicyBooting()` reads it); a
  host's own `bootScreen` should call it too, with its own visibility, or
  the desktop cannot tell when it ends and asks at once. The Notification
  Manager waits on the same hold (§4.11), so a host boot screen that passes
  `true` and stays mounted after it is hidden holds both for the session.

  Once the alert closes, whatever the answer, the link is removed from the
  address (`history.replaceState` with `withoutClassicyThemeLink(href)`),
  so a reload does not ask again. A page with several desktops asks once
  (the first to see the link claims it); one unmounted mid-question leaves
  the link in the address and hands it on to another mounted desktop that
  opens links. A second link arriving while one is asked about waits for
  that answer, then is asked about (it is not the first's to remove). A
  read that fails unexpectedly is logged (`classicyLog` error,
  `ClassicyThemeLink`) and gives the claim back. A desktop without the prop
  leaves the fragment alone.

```ts
import {
    createClassicyThemeLink,      // (theme, href?) => Promise<{ ok: true, url, payload } | { ok: false, error }>
    readClassicyThemeLink,        // (hash) => Promise<null | { ok: true, theme } | { ok: false, error }>
    classicyThemeLinkPayload,     // (hash) => payload string | null
    classicyThemeLinkUrl,         // (payload, href?) => address with the theme link | undefined
    classicyThemeLinkRemoteWallpaperHost, // (theme) => host of a remote http(s) picture | undefined
    withoutClassicyThemeLink,     // (href) => href without its fragment
    CLASSICY_THEME_LINK_KEY,      // "classicy-theme"
    CLASSICY_THEME_LINK_MAX_LENGTH, // 8192
} from '@classicy/classicy'

<Classicy themeLinks>…</Classicy>
```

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
| Themes | `useThemesTab({ packageIcon?, packageName, themesList, switchTheme, activeThemeId, smartScrolling, toggleSmartScrolling, doubleClickTitleToCollapse, toggleDoubleClickTitleToCollapse, saveTheme, loadThemeFile, copyThemeLink?, copiedThemeName? })` | "The current Appearance Package is <name>" with `packageIcon` (the active package's `icon`, from `useActiveClassicyAppearancePackage().icon`), else the generic package glyph (the icon tree's `system.extension`); the theme pop-up, `listClassicyPackageThemes` for the active package plus the active theme when it is not among them, so the pop-up is never blank (`ClassicyDesktopChangeTheme`); Save Theme… / Load Theme… (above); Copy Theme Link and its status line, only with `copyThemeLink` (the panel passes it while a desktop has `themeLinks` on; "Theme links" above); the scrolling and collapse checkboxes |
| Packages | `usePackagesTab({ packages, activePackageId, changePackage })` | A `ClassicyRadioInput` (`name="appearance_package"`, input ids `appearancePackageInputId(id)` → `appearance_package_<id>`) titled "Appearance Package" (which names its `radiogroup`) and listing every registered package as "<name> (<n> themes)" ("(1 theme)" for one), counting its selectable built-ins (`listClassicyPackageBuiltInThemes`: its defaults and presets, once per id), the active one on, and under it each package's seven `defaults.color.theme` swatches (`li[data-package-id]`, `aria-label` "<name> colors"); in the Colors tab's 210 px scroll region. Picking one dispatches `ClassicyDesktopChangeAppearancePackage { packageId }`, which keeps `customThemes` |
| Options | `useOptionsTab({ pkg, theme, editingCustomTheme, changeMetric })` | The active package's `knobs`: one group per family (humanized family name), one spinner per knob (its `label`), showing the value `getThemeVars` draws under the active package (`classicyDrawnThemeMeasurements(theme, pkg.id)`: `measurements.<family>.<key>`, or, when the theme lacks it, the package's defaults over the core floor, H-R29c; for a theme of another package, the active package's value wherever the theme carries no edit of its own, story 0235-xgi), and the knob's `default` only when none has the key; ids `appearanceOptionInputId({ family, key })` → `appearance_option_measurements_<family>_<key>`. Built with `ClassicySchemaForm`; entries are whole pixels clamped to `getThemeMetricFamilyBounds` and dispatched as `ClassicyDesktopChangeMetric { family, key, value }` (never `ChangeAppearanceOption`). Carries the fork notice ("Changing an option creates a Custom theme from “<name>”." / "Editing the “<name>” theme."). Knobs the reducer would refuse are left out: a family or key failing `isThemeMetricFamilyTarget` (a core group such as `window`, a name that is not lower camel case, or a pair making a reserved variable such as `menu.minWidth` → `--menu-min-width`) or bounds that are `undefined`; the left-out knobs are reported in one `ClassicyAppearance` warning per package. A package with no editable knob shows "The <name> package has no options." Under Platinum the tab shows six groups, "Control strip", "Menu frame", "Pager", "Balloon help", "Pop up slider" and "Scrollbar" (42 knobs; "Package knob families" below) |
| Desktop | `useDesktopTab({ bg, themePackage?, bgPosition, bgRepeat, bgSize, changeBackground, setBackgroundURL, alignBackground, repeatBackground, backgroundSize })` | The wallpaper picker (None first, which stores `""`: no picture, the desktop's solid color; then the wallpaper registry, §5), a picture URL field, and position, tiling and size (`ClassicyDesktopChangeBackground*`). `bg` is the resolved picture, `""` for none (the picker reads None and the preview shows the desktop color) |
| Colors | `useColorsTab({ theme, editingCustomTheme, changeColor, appId, colorFamilies? })` | The 28 `CLASSICY_THEME_COLOR_TARGETS` swatches in groups (`appearanceColorPickerId(target)`), then one group per family of the active package's `colorFamilies` (`appearanceColorFamilyPickerId(family, key)`; "Package color families"), dispatching `ClassicyDesktopChangeColor` (the family form for a package color), with the fork notice |
| Fonts | `useFontsTab({ typography, changeFont, changeFontSize })` | A family pop-up (the font registry, §5; a package's pixel strikes, a family named `"<family> <size>"`, are not listed) and a size per typography slot (`ClassicyDesktopChangeFont`, `ClassicyDesktopChangeFontSize`), then, while a package with `fontSmoothing: true` draws (Platinum; not System 7, whose chrome does not read it), Mac OS 8.5's "Smooth all fonts on screen" checkbox and its Size (`ClassicyDesktopChangeFontSmoothing { smoothFonts?, smoothFontsSize? }`, the theme's `typography.smoothFonts`, absent off, and `smoothFontsSize`, absent 12, a whole size within the font-size bounds; `ClassicyFontSmoothing.ts`). Off, the window titles and menus draw the UI family's strike at the chrome's size (`--ui-font-chrome`, `"Charcoal 12"` under Platinum), 1-bit (`--ui-font-chrome-smoothing: none`); on, at that size and up, the family itself, anti-aliased |
| Metrics | `useMetricsTab({ theme, packageId?, editingCustomTheme, changeMetric })` | One spinner per `CLASSICY_THEME_METRIC_TARGETS` entry, showing the value drawn under `packageId` (the active package; `withDrawnThemeMetrics`, so a theme of another package shows that package's metric wherever it carries no edit of its own, story 0235-xgi), grouped by `CLASSICY_THEME_METRIC_GROUPS` (Window, Controls, Buttons, Group Boxes, Layout), ids `appearanceMetricSpinnerId({ metricKey })` → `appearance_metric_<metricKey>`. Entries are rounded to whole pixels and clamped to the target's bounds, then dispatched as `ClassicyDesktopChangeMetric { metricKey, value }`; an empty entry dispatches nothing (the field shows its minimum until the next edit). Fork notice: "Changing a metric creates a Custom theme from “<name>”." |
| Sound | `useSoundTab({ soundPacks, soundPack, changeSoundPack, alerts, alertSound, changeAlertSound, alertVolume, changeAlertVolume, previewAlertVolume })` | The Sound Pack pop-up (`#soundPack`): `useClassicySoundPacks()` packs with no `packageId` or the active package's, plus the active theme's pack when another package owns it, written by `ClassicyDesktopChangeAppearanceOption { path: "sound.pack", value }`; Alert Sound and Alert Volume (§10; the slider auditions the alert when released, not when its drag's pointer stream is lost). `alerts` (`readonly { value, label }[]`, optional; new in 3.5, and a call without it works as in 3.1) is what the Alert Sound pop-up lists; omitted, it is the alerts of the pack that plays for the active theme (the registered pack named by `sound.pack`, else the default pack, `classicyPackAlerts(pack)`), and `alertSound` the alert in effect (`resolveClassicyAlertSound(pack, stored)`) |

`appearanceThemeEditNotice(themeName, editingCustomTheme, change)` returns
the shared notice string (Colors passes "a color", Metrics "a metric",
Options "an option").
Testing note: `ClassicyTabs` keeps every panel mounted, so panel tests scope
text queries to the visible `tabpanel`.

### CSS custom properties

The active theme is materialized as CSS custom properties by
`getThemeVars(theme, packageId)` (the active package's id: a theme of another
package takes that package's knobs) and applied inline on the desktop root by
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
| Highlight text | `--color-highlight-text`, derived: `--color-white` on a black Highlight Color (pure black or the theme's own `black`: 8.1's Black & White, which inverts), else `--color-black`, a dark highlight such as navy included (the List Manager's hilite mode colors white with the highlight and keeps black text black; `classicyIsBlackHighlight`). Selected text (`*::selection`, the base sheet) and both packages' selected list rows and tree nodes are the Highlight Color with this text (Platinum draws Standard File's selected row across the whole list, as Mac OS 8.5 does, `resources/screenshots/mac-os-8.5/date-time/85-standard-file-highlight.png`), as Mac OS 8.1 draws a selection in the one color its Appearance control panel sets (HIGOS8 Figure 1-4). Platinum's presets set their accent's highlight (their `theme-02`, Lavender's #CCCCFF by default), System 7's black. A Platinum theme saved before Platinum drew the Highlight Color (theme format 1: a desktop state with no `Appearance.themeFormat`, a version 1 theme file or link) whose Highlight is exactly 0xAAAAAA, the value every Platinum preset held then, is read with its accent's highlight, `color.theme[1]`, on load (`ClassicyThemeFormat.internal.ts`): its customs and active theme, once, since the state saved after holds `themeFormat: 2`; a format 2 theme keeps its Highlight, 0xAAAAAA (the Aluminum crayon) included. A host's own themes (`ClassicyDesktopLoadThemes`, a `defaultState` seed) and a bare theme object are read as written: a host theme copied from an older Platinum preset sets its Highlight to its `color.theme[1]` |
| System grays | `--color-system-01` … `--color-system-07` (light → dark; `03` is the standard control-surface gray) |
| Theme accents | `--color-theme-01` … `--color-theme-07` (light → dark accent ramp) |
| Window chrome | `--color-window-border`, `--color-window-border-outset`, `--color-window-border-inset`, `--color-window-frame`, `--color-window-title`, `--color-window-document` |
| Window metrics | `--window-control-size`, `--window-border-size`, `--window-padding-size`, `--window-scrollbar-size`, `--window-scrollbar-arrow-size` |
| Typography | `--header-font`/`--header-font-size`, `--body-font`/`--body-font-size`, `--ui-font`/`--ui-font-size`, `--mono-font`/`--mono-font-size`, `--digital-font`/`--digital-font-size` |
| Package colors | `--package-color-<family>-<key>`: the active theme's `color.families` ("Package color families" below), e.g. Platinum's `--package-color-gray-ramp-step2` |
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
  it draws Figs. 2-18 and 2-19 at rest, and Fig. 2-17's ghost in the figure's own grays;
  so does its checkbox (Fig. 2-8's #444444, #555555, #777777, #888888,
  #999999 and #AAAAAA, the new steps 5, 7 and 9 falling back to
  `--color-system-06`, `-05` and `-04`). **System 7** declares
  `outlineTriangle.checker` (#9999FF in color, white in 1-bit) and
  `controlStrip.face` / `darkEdge` / `shadow` / `pressedFace` (#CCCCCC /
  #444444 / #AAAAAA / #888888; white / black / black / white, the 1-bit
  strip drawing its grays through the 50% checker), and
  `controlStrip.pressedGlyphInk` / `pressedGlyphLight` / `pressedGlyphDark`
  (black / #777777 / #222222; white / black / black), a pressed collapse
  box's glyph darkened, inverted in 1-bit, as 7.5.5 draws it.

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

**Package knob families.** Platinum adds 34 families of its own (222 keys)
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
  groups under Platinum. The other 23 families are emitted and editable in
  theme files, but have no knob and no spinner.
- **Structural knobs (H-R13).** A knob variable that a base stylesheet
  (`classicy.base`) or component code reads is part of the component's
  interface, not of Platinum's look: every package's themes must emit it.
  So is one Platinum's own partials read without a fallback, since
  `ChangeTheme` may draw any package's theme under Platinum, whose sheet
  then reads that theme's variables (story 0225-ci7: a System 7 theme drawn
  under Platinum emitted no `--slider-*`, and the slider lost its channel,
  indicator and ticks).
  The core floor guarantees that: `CLASSICY_CORE_MEASUREMENT_DEFAULTS`
  (`src/Appearance/ClassicyCoreTheme.ts`, the core's own data at Platinum's
  values) holds the core five and every structural knob, and
  `classicyThemeMeasurementDefaults` completes every theme from it before
  the package's own values, so a package changes such geometry by
  overriding the knob's value, never the base CSS. 203 of the 222 are
  structural ("Structural: yes"; `ClassicyCoreTheme.test.ts` parses this
  table, so the floor and the column cannot drift), the 60 only Platinum's
  partials read among them (the Navigation Services dialog's grip, two
  `navDialog.grip*` knobs; Mac OS 8.5's menu bar and rows, the twelve
  `menu.*` knobs (sixteen) `_Menu.scss` and `_PopUpMenu.scss` read past
  `popUpMaxHeight` and `markPixel`; `_ControlStrip.scss`'s bevel, the
  `platinum-menu-frame` and `platinum-scrollbars` mixins'
  `--menu-frame-*` and `--scrollbar-thumb-grip-*`, `_Window.scss`'s windoid
  texture, `_QuickTimeMovieEmbed.scss`'s caption shadow, `_Slider.scss`'s
  seven, the selection and zoom rectangles' pens and checkers,
  `_SelectionMarquee.scss`'s and `_ZoomRects.scss`'s two each, and
  `_ApplicationSwitcher.scss`'s named buttons' least width, and
  `_Menu.scss`'s six `menuBar` knobs, the Application menu title's
  geometry, and the progress bar's three, `_ProgressBar.scss`'s art grid
  and `_StartupScreen.scss`'s startup frame, and the window outlines' pens
  and checkers, `_Window.scss`'s `dragOutline` and `growOutline` two each,
  and the screen bar titles' four, `_MenuBar.scss`'s `menuBar.titleGap`,
  `titleInset`, `appleTitleStart` and `appleTitleEnd`, and `_EasyOpen.scss`'s
  `dialog.openWithWidth` and `dialog.openWithAlertWidth`): until story 0225-ci7 the first 18 were look-only, Platinum's
  alone, and a theme of another package drawn under Platinum emitted none
  of them; the rectangles' four (stories 0228-e9l and 0230-n6c), the
  palette's one (integration review G round 3, F5), the title's six
  (integration review G round 6), the startup bar's two (the 8.5
  audit's F12, with the bar's grid), the outlines' four (the
  window-core track's round 3) and the bar titles' four (the
  window-chrome track's round 2) are on the floor for the same reason.
  Since story 0235-xgi a theme drawn under another package is completed
  from the drawing package's own defaults ("A theme drawn under another
  package", below), which supplies those knobs whatever the floor holds;
  they stay on the floor so no theme's emitted variables change. A package
  with stylesheets of its own may ignore them; its themes emit them anyway.
  The other eighteen are optional: the Navigation Services dialog's four
  `fileDialog` sizes, read with a fallback, the eleven `fileBrowserList`
  knobs (below), the `appleMenuOptions` family's two (the Apple Menu
  Options panel's 8.5 field width and row pitch, read with a fallback) and `zoomRects.enabled`, the zoom rectangles' opt-in (§4.1, "Zoom
  rectangles"), which the core reads with a fallback of 0 so a package
  that does not set it, and draws no rectangles, has no zoom.
- **Optional knobs.** A third kind of knob is read by a core derivation but
  has no floor value: `menuBar.bandBorders` and `menuBar.bandHeight`.
  `--menu-bar-height` is `menuBar.bandHeight` when a theme sets it to a
  finite number of zero or more (a fixed band, 3.5's knob, which neither
  shipped package now sets), else `window.controlSize +
  menuBar.bandBorders × window.borderSize` when a theme sets that (a
  negative value of either is ignored), else `window.controlSize × 2.5`
  (`ClassicyThemeDerivations.ts`). Neither can be structural, since a floor
  value would change every package's band. Platinum sets `bandBorders: 8`
  and System 7 `bandBorders: 9`: each bar is twenty rows at its default
  control size (12 and 11), as Mac OS 8.1, 8.5 and System 7.5 draw it, and
  follows the Metrics tab's control size and border (H-R25: a fixed band
  would not). Like any package knob each is also emitted as its own
  variable (`--menu-bar-band-borders`, `--menu-bar-band-height`);
  `bandBorders` is in the table below, which lists Platinum's knobs. Use this pattern when a derivation needs a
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
  metrics' `top`). Each is read from the measurements the theme draws with
  under the drawing package (`classicyDrawnThemeMeasurements(theme,
  packageId)`, as `getThemeVars` reads every knob), so a saved Custom
  theme, which persistence stores without the values equal to its
  package's defaults, keeps its package's rows, and a theme of another
  package takes the drawing package's.
  Each counts when that value is a finite number of zero or more; unset in
  the theme and in its package, rows step by `cell + padding` from
  `4 × padding`, as columns always do, so Platinum, which sets neither,
  lays its desktop out as before. System 7 sets `rowGap: 20` and `top: 28` (7.5's rows: label
  tops at y 60, 112, 164, 216 under its 20 px bar, a 52 px pitch for its
  32 px icons; `*-desktop-menubar-icons.png`).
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
| `controlStrip.bevelWidth` | `--control-strip-bevel-width` | 1 | "Bevel width", 0–4 | yes | _ControlStrip.scss |
| `controlStrip.pressedShift` | `--control-strip-pressed-shift` | 1 | "Pressed shift", 0–4 | yes | ClassicyControlStrip.scss |
| `controlStrip.collapseGlyphLeft` | `--control-strip-collapse-glyph-left` | 2 | "Collapse glyph left", 0–16 | yes | ClassicyControlStrip.scss |
| `controlStrip.collapseGlyphTop` | `--control-strip-collapse-glyph-top` | 7 | "Collapse glyph top", 0–32 | yes | ClassicyControlStrip.scss |
| `controlStrip.scrollGlyphLeft` | `--control-strip-scroll-glyph-left` | 2 | "Scroll glyph left", 0–16 | yes | ClassicyControlStrip.scss |
| `controlStrip.scrollGlyphTop` | `--control-strip-scroll-glyph-top` | 6 | "Scroll glyph top", 0–32 | yes | ClassicyControlStrip.scss |
| `controlStrip.moduleIconLeft` | `--control-strip-module-icon-left` | 2 | "Module icon left", 0–16 | yes | ClassicyControlStrip.scss |
| `controlStrip.moduleIconTop` | `--control-strip-module-icon-top` | 3 | "Module icon top", 0–32 | yes | ClassicyControlStrip.scss |
| `controlStrip.moduleArrowLeft` | `--control-strip-module-arrow-left` | 22 | "Module arrow left", 0–64 | yes | ClassicyControlStrip.scss |
| `controlStrip.moduleArrowTop` | `--control-strip-module-arrow-top` | 7 | "Module arrow top", 0–32 | yes | ClassicyControlStrip.scss |
| `menuFrame.borderWidth` | `--menu-frame-border-width` | 1 | "Border width", 0–4 | yes | _mixins.scss |
| `menuFrame.bevelWidth` | `--menu-frame-bevel-width` | 1 | "Bevel width", 0–4 | yes | _mixins.scss, _BevelButton.scss |
| `menuFrame.shadowWidth` | `--menu-frame-shadow-width` | 1 | "Shadow width", 0–4 | yes | _mixins.scss |
| `menuFrame.shadowStart` | `--menu-frame-shadow-start` | 1 | "Shadow start", 0–8 | yes | _mixins.scss |
| `menuFrame.shadowGap` | `--menu-frame-shadow-gap` | 0 | "Shadow gap", 0–4 | yes | _mixins.scss |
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
| `scrollbar.thumbGripWidth` | `--scrollbar-thumb-grip-width` | 7 | "Thumb grip width (across the bar)", 3–32 | yes | _scrollbars.scss |
| `scrollbar.thumbGripHeight` | `--scrollbar-thumb-grip-height` | 8 | "Thumb grip height (along the bar)", 3–32 | yes | _scrollbars.scss |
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
| `appleGuide.contentWidth` | `--apple-guide-content-width` | 341 | — | yes | AppleGuide.scss |
| `appleGuide.panelLines` | `--apple-guide-panel-lines` | 6 | — | yes | AppleGuidePanels.tsx |
| `appleGuide.windowLeft` | `--apple-guide-window-left` | 6 | — | yes | AppleGuideWindowPlacement.internal.ts |
| `appleGuide.windowBottom` | `--apple-guide-window-bottom` | 21 | — | yes | AppleGuideWindowPlacement.internal.ts |
| `appleGuide.headerHeight` | `--apple-guide-header-height` | 23 | — | yes | AppleGuide.scss |
| `appleGuide.headerPaddingX` | `--apple-guide-header-padding-x` | 5 | — | yes | AppleGuide.scss |
| `appleGuide.headerFontSize` | `--apple-guide-header-font-size` | 12 | — | yes | AppleGuide.scss |
| `appleGuide.bodyFontSize` | `--apple-guide-body-font-size` | 12 | — | yes | AppleGuide.scss |
| `appleGuide.bodyLineHeight` | `--apple-guide-body-line-height` | 14 | — | yes | AppleGuide.scss |
| `appleGuide.bodyPaddingTop` | `--apple-guide-body-padding-top` | 7 | — | yes | AppleGuide.scss |
| `appleGuide.bodyPaddingBottom` | `--apple-guide-body-padding-bottom` | 6 | — | yes | AppleGuide.scss |
| `appleGuide.bodyPaddingX` | `--apple-guide-body-padding-x` | 11 | — | yes | AppleGuide.scss |
| `appleGuide.paragraphGap` | `--apple-guide-paragraph-gap` | 14 | — | yes | AppleGuide.scss |
| `appleGuide.listIndent` | `--apple-guide-list-indent` | 10 | — | yes | AppleGuide.scss |
| `appleGuide.listItemGap` | `--apple-guide-list-item-gap` | 0 | — | yes | AppleGuide.scss |
| `appleGuide.footerHeight` | `--apple-guide-footer-height` | 25 | — | yes | AppleGuide.scss |
| `appleGuide.footerPaddingX` | `--apple-guide-footer-padding-x` | 3 | — | yes | AppleGuide.scss |
| `appleGuide.footerPaddingTop` | `--apple-guide-footer-padding-top` | 3 | — | yes | AppleGuide.scss |
| `appleGuide.pagerCellHeight` | `--apple-guide-pager-cell-height` | 14 | — | yes | AppleGuide.scss |
| `appleGuide.pagerArrowWidth` | `--apple-guide-pager-arrow-width` | 19 | — | yes | AppleGuide.scss |
| `appleGuide.pagerPageWidth` | `--apple-guide-pager-page-width` | 16 | — | yes | AppleGuide.scss |
| `appleGuide.pagerGlyphHalfHeight` | `--apple-guide-pager-glyph-half-height` | 6 | — | yes | AppleGuide.scss |
| `appleGuide.pagerGlyphDepth` | `--apple-guide-pager-glyph-depth` | 7 | — | yes | AppleGuide.scss |
| `appleGuide.pagerPunchHalfHeight` | `--apple-guide-pager-punch-half-height` | 4 | — | yes | AppleGuide.scss |
| `appleGuide.pagerPunchDepth` | `--apple-guide-pager-punch-depth` | 5 | — | yes | AppleGuide.scss |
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
| `dialog.openWithWidth` | `--dialog-open-with-width` | 437 | — | yes | _EasyOpen.scss (Platinum: Mac OS Easy Open's box, frame included) |
| `dialog.openWithAlertWidth` | `--dialog-open-with-alert-width` | 380 | — | yes | _EasyOpen.scss (Platinum: Easy Open's stop alert, frame included) |
| `formControl.fileInputHiddenSize` | `--form-control-file-input-hidden-size` | 1 | — | yes | ClassicyFileInput.scss |
| `controlPanel.listMaxHeight` | `--control-panel-list-max-height` | 180 | — | yes | DriveSetupList.scss |
| `controlPanel.colorsScrollMaxHeight` | `--control-panel-colors-scroll-max-height` | 210 | — | yes | ClassicyAppearanceManager.Colors.scss |
| `progressBar.stripeWidth` | `--progress-bar-stripe-width` | 10 | — | yes | ClassicyProgressBar.scss |
| `progressBar.pixel` | `--progress-bar-pixel` | 1 | — | yes | _ProgressBar.scss (the grid of Platinum's determinate bar, Mac OS 8.5's, pixel for pixel) |
| `progressBar.startupWidth` | `--progress-bar-startup-width` | 160 | — | yes | _StartupScreen.scss (the startup screen's progress bar, its frame, Mac OS 8.5's) |
| `progressBar.startupHeight` | `--progress-bar-startup-height` | 12 | — | yes | _StartupScreen.scss (the startup screen's progress bar, its frame, Mac OS 8.5's) |
| `utilityTitleBar.textureWidth` | `--utility-title-bar-texture-width` | 3 | — | yes | _Window.scss (System 7's floating window's dots; Platinum's windoid dots take `--window-utility-dot-cell`, three border widths) |
| `utilityTitleBar.textureHeight` | `--utility-title-bar-texture-height` | 3 | — | yes | _Window.scss (System 7's floating window's dots; Platinum's windoid and the Application Switcher's palette take `--window-utility-dot-cell`) |
| `boot.halftoneTile` | `--boot-halftone-tile` | 4 | — | yes | ClassicyBootSequence.scss |
| `helpButton.glyphSize` | `--help-button-glyph-size` | 14 | — | yes | ClassicyHelpButton.scss |
| `quickTime.captionShadowBlur` | `--quick-time-caption-shadow-blur` | 3 | — | yes | _QuickTimeMovieEmbed.scss |
| `menu.popUpMaxHeight` | `--menu-pop-up-max-height` | 300 | — | yes | ClassicyComboBox.tsx, ClassicyPopUpMenu.scss, ClassicyPopUpMenu.tsx |
| `menu.markPixel` | `--menu-mark-pixel` | 1 | — | yes | _marks.scss (Charcoal's menu check and diamond; on the floor so a theme of another package drawn under Platinum keeps its marks) |
| `navDialog.titleBarHeight` | `--nav-dialog-title-bar-height` | 20 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the dialog's title bar rows, the line under it apart) |
| `navDialog.inset` | `--nav-dialog-inset` | 14 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the left parts' inset from the content box's left (8.5: 12 inside the face, the face 2 inside)) |
| `navDialog.listRightInset` | `--nav-dialog-list-right-inset` | 15 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the list's and the bevel buttons' right inset) |
| `navDialog.buttonRightInset` | `--nav-dialog-button-right-inset` | 14 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the New and default buttons' right inset (the default's ring 9 from the face's right)) |
| `navDialog.locationTop` | `--nav-dialog-location-top` | 13 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the Location pop-up's top) |
| `navDialog.locationWidth` | `--nav-dialog-location-width` | 200 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the Location pop-up's width) |
| `navDialog.locationHeight` | `--nav-dialog-location-height` | 20 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the Location pop-up's height) |
| `navDialog.bevelTop` | `--nav-dialog-bevel-top` | 10 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the Shortcuts, Favorites and Recent buttons' top) |
| `navDialog.bevelWidth` | `--nav-dialog-bevel-width` | 36 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: each of those buttons' width) |
| `navDialog.bevelHeight` | `--nav-dialog-bevel-height` | 27 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: their height) |
| `navDialog.listTop` | `--nav-dialog-list-top` | 41 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the list's top) |
| `navDialog.listBottom` | `--nav-dialog-list-bottom` | 104 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Open's list bottom from the content box's bottom) |
| `navDialog.saveListBottom` | `--nav-dialog-save-list-bottom` | 95 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Save's list bottom) |
| `navDialog.formatRowHeight` | `--nav-dialog-format-row-height` | 29 | — | yes | ClassicyNavigationDialog.scss and ClassicyFileDialog.tsx (Mac OS 8.5's Navigation Services: the Format row a Save with more than one format adds under the name row, the window growing by it and the list keeping its height; measured on NavSvcs 1.1's Figure 16, "Save: SimpleText", whose name-to-Format pitch is 17.3 of its pixels at its 12.2-pixel, 20 px row pitch: 28.4, so 29; no 8.5 application saves with formats through Navigation Services) |
| `navDialog.headerHeight` | `--nav-dialog-header-height` | 21 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the list's header, its top line included) |
| `navDialog.rowHeight` | `--nav-dialog-row-height` | 20 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: a row's pitch, its white line included) |
| `navDialog.rowIndent` | `--nav-dialog-row-indent` | 20 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: a disclosed folder's rows' indent, measured in Appearance's Choose a File with 3D Graphics disclosed, `platinum-85-nav-disclosed-512x384.png`: the child's icon and name 20 px right of the folder's) |
| `navDialog.triangleLeft` | `--nav-dialog-triangle-left` | 7 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: a row's disclosure triangle from the list's inside left) |
| `navDialog.iconLeft` | `--nav-dialog-icon-left` | 19 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: a row's icon) |
| `navDialog.nameLeft` | `--nav-dialog-name-left` | 37 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: a row's name) |
| `navDialog.showBottom` | `--nav-dialog-show-bottom` | 75 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Open's Show pop-up bottom) |
| `navDialog.showLabelWidth` | `--nav-dialog-show-label-width` | 42 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the Show and Format labels' width) |
| `navDialog.showWidth` | `--nav-dialog-show-width` | 224 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the Show and Format pop-ups' width) |
| `navDialog.messageBottom` | `--nav-dialog-message-bottom` | 54 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Open's message line bottom) |
| `navDialog.saveMessageBottom` | `--nav-dialog-save-message-bottom` | 49 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Save's message line bottom) |
| `navDialog.nameBottom` | `--nav-dialog-name-bottom` | 65 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Save's name field bottom) |
| `navDialog.nameFieldLeft` | `--nav-dialog-name-field-left` | 71 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the name field's left) |
| `navDialog.nameFieldWidth` | `--nav-dialog-name-field-width` | 220 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the name field's width) |
| `navDialog.nameFieldHeight` | `--nav-dialog-name-field-height` | 22 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: its height) |
| `navDialog.newBottom` | `--nav-dialog-new-bottom` | 66 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the New button's bottom) |
| `navDialog.dividerBottom` | `--nav-dialog-divider-bottom` | 41 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: the divider's bottom) |
| `navDialog.buttonBottom` | `--nav-dialog-button-bottom` | 14 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Help, Cancel and the default button's bottom) |
| `navDialog.buttonWidth` | `--nav-dialog-button-width` | 83 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Cancel's, the default's and New's width) |
| `navDialog.buttonHeight` | `--nav-dialog-button-height` | 20 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: their height) |
| `navDialog.cancelRight` | `--nav-dialog-cancel-right` | 109 | — | yes | ClassicyNavigationDialog.scss (Mac OS 8.5's Navigation Services: Cancel's right inset) |
| `navDialog.gripInset` | `--nav-dialog-grip-inset` | 3 | — | yes | _NavigationDialog.scss (Mac OS 8.5's Navigation Services: the size box's grip from the frame's right and bottom) |
| `navDialog.gripSize` | `--nav-dialog-grip-size` | 12 | — | yes | _NavigationDialog.scss (Mac OS 8.5's Navigation Services: the grip's size) |
| `navDialog.newFolderWidth` | `--nav-dialog-new-folder-width` | 251 | — | yes | ClassicyFileDialog.tsx (Mac OS 8.5's Navigation Services: the New Folder dialog's width) |
| `navDialog.newFolderHeight` | `--nav-dialog-new-folder-height` | 124 | — | yes | ClassicyFileDialog.tsx (Mac OS 8.5's Navigation Services: its height) |
| `fileDialog.width` | `--file-dialog-width` | 427 | — | no | ClassicyFileDialog.tsx (read with a fallback: Platinum's Open dialog, 429 px across its frame as 8.5's) |
| `fileDialog.height` | `--file-dialog-height` | 285 | — | no | ClassicyFileDialog.tsx (8.5's Open: 287 rows across its frame) |
| `fileDialog.saveWidth` | `--file-dialog-save-width` | 427 | — | no | ClassicyFileDialog.tsx (8.5's Save: 429 across its frame) |
| `fileDialog.saveHeight` | `--file-dialog-save-height` | 291 | — | no | ClassicyFileDialog.tsx (8.5's Save with no Format pop-up: 293 rows) |
| `menu.firstTitleLeft` | `--menu-first-title-left` | 9 | — | yes | _Menu.scss (Mac OS 8.5's menu bar: the Apple title's box from the bar's left) |
| `menu.titlePadding` | `--menu-title-padding` | 6 | — | yes | _Menu.scss (8.5: clear on each side of a bar title's text; the title boxes abut) |
| `menu.imageSize` | `--menu-image-size` | 16 | — | yes | _Menu.scss, _PopUpMenu.scss (a menu's small icons and the Apple title's) |
| `menu.markInset` | `--menu-mark-inset` | 4 | — | yes | _Menu.scss, _PopUpMenu.scss (8.5: the mark column from a menu's left black border) |
| `menu.textInset` | `--menu-text-inset` | 21 | — | yes | _Menu.scss, _PopUpMenu.scss (8.5: a title's pen from the left black border, its ink at 22) |
| `menu.imageInset` | `--menu-image-inset` | 19 | — | yes | _Menu.scss, _PopUpMenu.scss (8.5: a small icon from the left black border) |
| `menu.imageTextInset` | `--menu-image-text-inset` | 39 | — | yes | _Menu.scss, _PopUpMenu.scss (8.5: a title's pen after an icon, its ink at 40) |
| `menu.textEnd` | `--menu-text-end` | 12 | — | yes | _Menu.scss, _PopUpMenu.scss (8.5: the widest title's pen end from the right black border, its last ink at 13) |
| `menu.shortcutEnd` | `--menu-shortcut-end` | 16 | — | yes | _Menu.scss (8.5: a command key's last ink from the right black border) |
| `menu.arrowEnd` | `--menu-arrow-end` | 7 | — | yes | _Menu.scss (8.5: the submenu triangle's apex from the right black border) |
| `menu.scrollArrowInset` | `--menu-scroll-arrow-inset` | 19 | — | yes | _PopUpMenu.scss (8.5: a scroll indicator's base from the left black border) |
| `menu.scrollArrowEdge` | `--menu-scroll-arrow-edge` | 6 | — | yes | _PopUpMenu.scss (8.5: a scroll indicator's rows from the top or bottom black border) |
| `menu.rowHeight` | `--menu-row-height` | 16 | — | yes | _Menu.scss (8.1 and 8.5: a menu row's height, Charcoal 12's) |
| `menu.imageRowHeight` | `--menu-image-row-height` | 18 | — | yes | _Menu.scss (8.5: a row with a small icon, the Apple menu's) |
| `menu.dividerHeight` | `--menu-divider-height` | 6 | — | yes | _Menu.scss (8.1 and 8.5: a divider's slot) |
| `menu.dividerTop` | `--menu-divider-top` | 2 | — | yes | _Menu.scss (8.1 and 8.5: the divider's line, rows into its slot) |
| `table.resizerWidth` | `--table-resizer-width` | 15 | — | yes | ClassicyTable.scss |
| `stripMenu.overlap` | `--strip-menu-overlap` | 3 | — | yes | ClassicyControlStrip.tsx |
| `dither.tileSize` | `--dither-tile-size` | 0 | — | yes | _dither.scss |
| `slider.pixel` | `--slider-pixel` | 1 | — | yes | _Slider.scss |
| `slider.channel` | `--slider-channel` | 7 | — | yes | _Slider.scss |
| `slider.thumbAlong` | `--slider-thumb-along` | 15 | — | yes | _Slider.scss |
| `slider.thumbAcross` | `--slider-thumb-across` | 17 | — | yes | _Slider.scss |
| `slider.thumbRise` | `--slider-thumb-rise` | 3 | — | yes | _Slider.scss |
| `slider.tickWidth` | `--slider-tick-width` | 3 | — | yes | _Slider.scss |
| `slider.tickHeight` | `--slider-tick-height` | 8 | — | yes | _Slider.scss |
| `checkbox.pixel` | `--checkbox-pixel` | 1 | — | yes | _marks.scss (the grid of the checkbox's check, mixed dash and X, Figure 2-8's bitmaps; on the floor so a theme of another package drawn under Platinum keeps its checkboxes) |
| `fileBrowserList.mediumIconSize` | `--file-browser-list-medium-icon-size` | 16 | — | no | FinderViewOptions.ts (`LIST_VIEW_ICON_SIZE_VARS`, which the file browser reads; optional; HIGOS8 Fig. 2-24) |
| `fileBrowserList.rowPadding` | `--file-browser-list-row-padding` | 1 | — | no | ClassicyFileBrowserViewTable.scss (optional; HIGOS8 Fig. 2-24) |
| `fileBrowserList.disclosureInset` | `--file-browser-list-disclosure-inset` | 3 | — | no | _Table.scss (optional; Mac OS 8.5's list: the disclosure triangle's box in the name cell, whose art starts about 5 px in, so the triangle draws from 8.5's +8) |
| `fileBrowserList.iconInset` | `--file-browser-list-icon-inset` | 22 | — | no | _Table.scss (optional; 8.5: the small icon's left edge) |
| `fileBrowserList.nameInset` | `--file-browser-list-name-inset` | 42 | — | no | _Table.scss (optional; 8.5: the name text's start) |
| `fileBrowserList.nameColumnWidth` | `--file-browser-list-name-column-width` | 215 | — | no | ClassicyFileBrowser.tsx (optional; 8.5's Name column; set, the list is 8.5's: the last column fills, the headers move) |
| `fileBrowserList.dateColumnWidth` | `--file-browser-list-date-column-width` | 178 | — | no | ClassicyFileBrowser.tsx (optional; 8.5's Date Modified, and Date Created) |
| `fileBrowserList.sizeColumnWidth` | `--file-browser-list-size-column-width` | 66 | — | no | ClassicyFileBrowser.tsx (optional; 8.5's Size) |
| `fileBrowserList.kindColumnWidth` | `--file-browser-list-kind-column-width` | 170 | — | no | ClassicyFileBrowser.tsx (optional; 8.5's Kind, its own width wherever it stands) |
| `fileBrowserList.dateColumnMinWidth` | `--file-browser-list-date-column-min-width` | 83 | — | no | ClassicyFileBrowser.tsx (optional; the narrowest a date column resizes to) |
| `fileBrowserList.dateFitPadding` | `--file-browser-list-date-fit-padding` | 11 | — | no | ClassicyFileBrowser.tsx (optional; the room a date form needs past its text as the browser measures it: 8.5 left 21-25 px past its text's ink, but Classicy's Geneva sets the abbreviated date 4 px (Chromium, 159 px) to 11 px (Firefox, 166.2 px) wider, so 11 keeps 8.5's 178-px default column on the abbreviated form in both) |
| `appleMenuOptions.countFieldWidth` | `--apple-menu-options-count-field-width` | 38 | — | no | ClassicyAppleMenuOptions.scss (optional; 8.5's count fields) |
| `appleMenuOptions.rowPitch` | `--apple-menu-options-row-pitch` | 45 | — | no | ClassicyAppleMenuOptions.scss (optional; 8.5's field pitch) |
| `selectionMarquee.width` | `--selection-marquee-width` | 2 | — | yes | _SelectionMarquee.scss (on the floor so a theme of another package drawn under Platinum keeps its selection rectangle) |
| `selectionMarquee.tileSize` | `--selection-marquee-tile-size` | 2 | — | yes | _SelectionMarquee.scss |
| `zoomRects.enabled` | `--zoom-rects-enabled` | 1 | — | no | ClassicyZoomRects.ts (optional, the package's opt-in; fallback 0) |
| `menuBar.bandBorders` | `--menu-bar-band-borders` | 8 | — | no | ClassicyThemeDerivations.ts (optional, `--menu-bar-height`: the control size and this many border widths, the screen bar's rows, which Platinum's menu bar sheet draws that tall, Mac OS 8.1's and 8.5's twenty at Control Size 12; without it the band is the control size × 2.5) |
| `menuBar.titleGap` | `--menu-bar-title-gap` | 13 | — | yes | _MenuBar.scss (a bar title's pen after the last title's advance, 8.1's and 8.5's strides; on the floor so a theme of another package drawn under Platinum keeps its bar) |
| `menuBar.titleInset` | `--menu-bar-title-inset` | 9 | — | yes | _MenuBar.scss (an open title's highlight either side of its text, and its pull-down's left side) |
| `menuBar.appleTitleStart` | `--menu-bar-apple-title-start` | 5 | — | yes | _MenuBar.scss (the apple's first column after the bar's padding, 8.5's column 17) |
| `menuBar.appleTitleEnd` | `--menu-bar-apple-title-end` | 1 | — | yes | _MenuBar.scss (the Apple title's end before the first title's box, File's pen on 8.5's column 43) |
| `zoomRects.steps` | `--zoom-rects-steps` | 11 | — | yes | ClassicyZoomRects.ts |
| `zoomRects.growthPercent` | `--zoom-rects-growth-percent` | 140 | — | yes | ClassicyZoomRects.ts |
| `zoomRects.firstStep` | `--zoom-rects-first-step` | 5 | — | yes | ClassicyZoomRects.ts |
| `zoomRects.trail` | `--zoom-rects-trail` | 0 | — | yes | ClassicyZoomRects.ts |
| `zoomRects.rate` | `--zoom-rects-rate` | 60 | — | yes | ClassicyZoomRects.ts |
| `zoomRects.width` | `--zoom-rects-width` | 2 | — | yes | _ZoomRects.scss (on the floor for the same reason) |
| `zoomRects.tileSize` | `--zoom-rects-tile-size` | 2 | — | yes | _ZoomRects.scss |
| `applicationSwitcher.namedButtonWidth` | `--application-switcher-named-button-width` | 150 | — | yes | _ApplicationSwitcher.scss (the palette's named buttons' least width, Mac OS 8.5's; on the floor for the same reason) |
| `menuBar.endInset` | `--menu-bar-end-inset` | 11 | — | yes | _Menu.scss (the menu bar's right end after the Application menu's title, Mac OS 8.5's; on the floor for the same reason; System 7's own is 6) |
| `menuBar.switcherTitleStart` | `--menu-bar-switcher-title-start` | 6 | — | yes | _Menu.scss (the Application menu title's padding before its icon) |
| `menuBar.switcherTitleGap` | `--menu-bar-switcher-title-gap` | 5 | — | yes | _Menu.scss (between the title's icon and the front application's name) |
| `menuBar.switcherTitleEnd` | `--menu-bar-switcher-title-end` | 7 | — | yes | _Menu.scss (the title's padding after its name, or after its icon alone) |
| `menuBar.titleArtSize` | `--menu-bar-title-art-size` | 16 | — | yes | _Menu.scss (the title's icon) |
| `menuBar.clockEnd` | `--menu-bar-clock-end` | 6 | — | yes | _Menu.scss (the clock's padding before the title's grip: its last ink seven pixels clear of it) |
| `dragOutline.width` | `--drag-outline-width` | 2 | — | yes | _Window.scss (the drag outline's band: Mac OS 8.5's two pixels, System 7's one; on the floor for the selection rectangle's reason) |
| `dragOutline.tileSize` | `--drag-outline-tile-size` | 2 | — | yes | _Window.scss |
| `growOutline.width` | `--grow-outline-width` | 1 | — | yes | _Window.scss (the grow image's line, one pixel in both) |
| `growOutline.tileSize` | `--grow-outline-tile-size` | 2 | — | yes | _Window.scss |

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
derived from them. Only Platinum reads them; they are on the core floor
all the same (structural, story 0225-ci7), so a theme of another package
drawn under Platinum keeps the slider.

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
  the floor's keys it leaves out, the knobs only Platinum's partials read
  included (story 0225-ci7); only Platinum's optional `fileBrowserList`
  knobs are never filled (Storybook's Test Pack declares `controlStrip {
  cellHeight, tabWidth, bevelWidth }`;
  `storybook/.storybook/StorybookPackageKnobs.test.ts` checks every
  Storybook package). An unknown or missing id gets the registered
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
  theme from the drawing package's defaults before it walks it (below), so
  a theme that reaches it unmigrated (a preview, a story, a test) never
  emits `undefined` or `NaNpx`. The Options and Metrics tabs show the value
  drawn when the theme lacks the key. Theme export, Platinum's registration
  of its presets, `ClassicyDesktopLoadThemes` and package activation fill
  from the theme's own package (theme data, never the drawing package's).
- **A theme drawn under another package** (story 0235-xgi). `ChangeTheme`
  may activate another package's theme (a reload keeps it), and a preset or
  Custom theme stays active when a registry change alters what draws (a
  host dropping a package; `ClassicyDesktopChangeAppearancePackage` itself
  activates the new package's own theme), so the drawing package's
  stylesheet reads a theme its package never completed (a Platinum theme
  under System 7 lacked 156 of the variables System 7's sheet reads without
  a fallback).
  - **Who passes the drawing package.** `getThemeVars(theme,
    drawnPackageId?)` takes the package drawing the theme, and so do
    `classicyDesktopIconMetrics(theme, drawnPackageId?)` and
    `readClassicyDesktopIconMetrics(theme, el?, drawnPackageId?)`.
    `ClassicyDesktop` passes the resolved `Appearance.packageId`;
    `ClassicyWindow`'s menu-bar height, the desktop Clean Up (from the
    draft's `packageId`), the file browser's icon view, the Options and
    Metrics tabs and Storybook's plain frame pass it too. The measurements
    are completed with `classicyDrawnThemeMeasurements(theme,
    drawnPackageId)` (`withDrawnThemeMetrics` for a whole theme).
  - **The completion order.** Under the theme's own package, or with no
    `drawnPackageId`, it is `withDefaultThemeMetrics(theme,
    classicyThemeMeasurementDefaults(theme.package))`, as before. Under
    another package it is, key by key:
    1. the core floor;
    2. the drawing package's defaults;
    3. the measurements of the built-in theme the drawing package names
       for foreign themes, `ClassicyAppearancePackage.foreignThemeDefaults`
       (the id of its defaults or of a preset; absent, its defaults;
       `classicyForeignThemeMeasurementDefaults(packageId)`). System 7
       names its color preset, `system7-color`, so a Platinum theme under
       System 7 draws System 7's color look (beveled boxes, scroll-bar
       grips, no 1-bit dither), not its black-and-white one. Platinum
       names none. The registry refuses an id that names none of the
       package's built-ins. A foreign theme naming an `assetVariant` that
       one of the drawing package's built-ins names (its defaults first,
       then its presets) completes from that built-in instead, and draws
       the drawing package's art of that variant (§5, "Per-theme
       variants"): a Platinum theme naming `bw` draws System 7's 1-bit
       knobs and art under System 7; one naming a variant no built-in
       names takes `foreignThemeDefaults` and the base art (fix round 2);
    4. the theme's own values: every value that differs from its own
       package's default (the core five included), and every value its
       explicit-edit record names (below).
  - **What that draws.** A Platinum theme under System 7 draws System 7's
    knobs (`--window-control-size` 11, `--window-scrollbar-size` 16,
    `--title-bar-box-gap`, Standard File's layout), and the reverse draws
    Platinum's. An edit the theme carries wins under every package. A value
    equal to its package's default, and not in the record, follows the
    drawing package's (as persistence has it), so an opt-in follows the
    drawing package too: a theme carrying its package's
    `zoomRects.enabled: 1` draws no zoom under a package that has not opted
    in, and one that set it to 0 keeps it off everywhere.
  - **The explicit-edit record** (`ClassicyTheme.measurementPins`, family →
    keys; fix round 1). Without it, a value the user sets to the theme's own
    package default while another package draws (Control Size 12 on a
    Platinum theme under System 7, which draws 11) would change nothing
    drawn. Five editable knobs differ between the shipped packages:
    `window.controlSize`, `window.scrollbarSize`,
    `window.utilityTitleBarHeight` and `button.minWidth` (Metrics), and
    `menuFrame.shadowStart` (Platinum's Options).
    - **Written.** `ClassicyDesktopChangeMetric` (either form) records such
      a value (`updateClassicyMeasurementPin`, `ClassicyThemeMeasurementPins.ts`)
      and clears the key when a later edit moves it off the default or is
      made under the theme's own package. The record changing is an edit,
      so a built-in forks into its Custom theme as for any edit.
    - **Honored.** Drawing and `withoutDefaultThemeMeasurements` (so
      persistence) keep a recorded leaf. Theme files carry it
      (`ClassicyThemeSchema`: camelCase families, each an array of
      camelCase keys named once). `migrateClassicyState` normalizes a
      malformed one (`withValidClassicyMeasurementPins`).
    - **Off-limits to options.** `ClassicyDesktopChangeAppearanceOption`
      cannot write it: `measurementPins` is a reserved root, like
      `measurements`.
    - **Never written by a single-package host.** A host that draws only
      its own package's themes never writes the record, so its persisted
      bytes are what they were
      (`ClassicyThemeMeasurementPins.platinumOnly.test.ts` compares them
      with the build's before the record). A theme file exported where
      another package drew the theme may carry one, and importing it keeps
      it; it changes nothing drawn while the theme's own package draws.
    - **Kept when the theme's own package draws again.** The record stays
      on the theme after its own package draws it again, until each key is
      edited (an edit under the theme's own package clears that key), so
      the recorded value still holds if the other package draws again. A
      recorded leaf of a non-core family stays in persisted state meanwhile,
      though it equals the default; that is the record doing its job, not a
      leak.
  - **A theme whose package is not registered** keeps all its values,
    since nothing tells its edits from its package's defaults (persistence
    keeps them all too). The visible effect: its core five and every knob
    it carries win over the drawing package's. A theme naming an
    unregistered package, or a saved Platinum Custom on a host that
    registers only System 7, draws with Control Size 12, scroll bar 17 and
    `dither.tileSize` 0 under System 7; the drawing package supplies only
    the knobs it lacks.
  - **Not completed this way.** Nothing of the drawing package's is written
    to the theme, so persisted state holds the theme's own values alone,
    and a theme and its stored copy draw the same. Package colors are not
    completed this way: they are the theme's palette
    (`classicyThemeColorFamilyDefaults(theme.package)`), and every read of
    one carries a `--color-*` fallback. Render code that reads the
    desktop's live variables (`readClassicyThemeVar`) already gets the
    drawn values.
  - **The test.** `ClassicyPackageKnobReads.test.ts` reads every workspace
    package's stylesheet (`packages/appearance/<id>/src/styles/<id>.scss`).
    It draws every registered package's themes (and their stored copies,
    and a package declaring only the core five) under every registered
    package. It requires every variable the drawing package's sheet and the
    core's base sheets read without a fallback, and every knob the drawing
    package declares, and an unedited foreign theme to draw the drawing
    package's foreign reference.
- **Persistence.** `sanitizeStateForPersistence` stores each theme without
  the package-family values equal to its package's defaults
  (`withoutDefaultThemeMeasurements(theme, defaults)`), and drops a family
  that this empties. So persisted state keeps only what a user changed, and
  a later change to a package's knob defaults reaches existing users. A
  theme whose package is not registered when state is saved (Platinum's
  included, before Platinum registers) is stored whole, so an edit that
  happens to equal another package's value is never lost. A leaf the
  theme's explicit-edit record (`measurementPins`) names is kept even when
  it equals the default.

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
| `--window-zoom-margin` | `borderSize × 3` | 3 | ClassicyWindow.tsx (the standard state's border, Inside Macintosh's three pixels) |
| `--window-resize-inset` | `max(0, paddingSize - borderSize)` | 5 | ClassicyWindow.tsx |
| `--window-header-font-size` | `uiSize × 0.865` | 12.11 (unrounded) | ClassicyWindow.scss |
| `--window-title-stripe-height` | `controlSize × 1.25` | 15 | ClassicyWindowTitleBar.scss |
| `--menu-bar-height` | `menuBar.bandHeight` (when 0 or more), else `controlSize + menuBar.bandBorders × borderSize` (when 0 or more), else `controlSize × 2.5` | 20 (Platinum's band; 30 without a knob) | ClassicyWindow.tsx, _MenuBar.scss |
| `--chrome-text-font-size` | `round(uiSize × 6 / 7)` | 12 | _mixins.scss, _MenuBar.scss, _Window.scss, _Alert.scss, ClassicyFontSmoothing.ts |
| `--chrome-text-small-font-size` | `round(uiSize × 5 / 7)` | 10 | _mixins.scss, _Alert.scss, ClassicyFontSmoothing.ts |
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
| `--window-max-height-reserve` | `controlSize × 4 + paddingSize` | 54 | ClassicyWindow.scss, ClassicyWindow.tsx (`windowStyle`: the floor of the inline height cap) |
| `--window-contents-chrome-height` | `controlSize + paddingSize × 1.5` | 21 | ClassicyWindow.scss, ClassicyWindowMenuBar.scss |
| `--window-contents-header-chrome-height` | `controlSize × 3 + paddingSize` | 42 | ClassicyWindow.scss, ClassicyWindowMenuBar.scss |
| `--window-modal-contents-chrome-height` | `titleBarHeight + borderSize + paddingSize × 0.75` | 24.5 | ClassicyWindow.scss |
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
| `--checkbox-x-mark-font-size` | `uiSize × 1.25` | 17.5 (unrounded) | none: deprecated, still emitted for a host stylesheet that reads it (Platinum draws Figure 2-8's X since story 0225-ci7) |
| `--checkbox-x-mark-line-height` | `uiSize × 0.65` | 9.1 (unrounded) | none: deprecated, as above |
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
| `--window-title-bar-rows` | `max(titleBarHeight + borderSize, controlSize + borderSize × 8)` | 20 | _Window.scss, _WindowFrame.scss (Platinum: a document or movable modal window's bar rows, never clipping its boxes) |
| `--window-control-box-glyph-inset` | `controlSize / 2 - borderSize` | 5 | _Window.scss (Platinum: the zoom and collapse glyphs' place in a box's frame) |
| `--window-utility-control-box-glyph-inset` | `max(0, utilityTitleBarHeight - borderSize × 4) / 2` | 3 | _mixins.scss (Platinum: a floating window's glyphs) |
| `--window-utility-dot-cell` | `borderSize × 3` | 3 | _mixins.scss (Platinum: a floating window's dot cell) |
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
- the named derivations (`CLASSICY_THEME_DERIVATIONS`, 125 names);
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
| `--window-control-size` | `--window-collapsed-height`, `--window-utility-collapsed-height`, `--window-title-stripe-height`, `--menu-bar-height`, `--menu-min-width`, `--menu-item-icon-size`, `--menu-item-icon-gap`, `--popup-height`, `--popup-mini-size`, `--popup-arrow-width`, `--control-glyph-size`, `--control-square-size`, `--button-square-width`, `--tab-height`, `--tab-min-width`, `--tab-min-width-large`, `--slider-thumb-width`, `--slider-thumb-height`, `--control-row-height`, `--progress-height`, `--window-max-height-reserve`, `--window-contents-chrome-height`, `--window-contents-header-chrome-height`, `--window-utility-contents-chrome-height`, `--window-placard-end-reserve`, `--window-modal-title-reserve`, `--window-menu-bar-height`, `--control-label-spacing`, `--radio-mark-width`, `--radio-mixed-mark-top`, `--radio-mixed-mark-height`, `--radio-mixed-mark-border`, `--quick-time-control-icon-size`, `--tab-scroll-arrow-size`, `--tab-scroll-arrow-size-large`, `--tab-min-width-medium`, `--tab-height-large`, `--assistant-header-gap`, `--assistant-accessory-icon-medium`, `--assistant-accessory-icon-large`, `--button-toolbar-square-button-width`, `--disclosure-triangle-offset`, `--picker-swatch-size`, `--quick-time-controls-end-reserve`, `--quick-time-volume-bar-length`, `--quick-time-volume-bar-offset`, `--quick-time-thumb-rise`, `--quick-time-thumb-shift-inline`, `--quick-time-volume-track-top`, `--quick-time-progress-track-top`, `--quick-time-progress-track-height`, `--radio-offset-top`, `--tab-scroll-button-min-width`, `--tab-small-row-indent`, `--tab-small-icon-size`, `--text-editor-auto-min-height`, `--drive-setup-list-min-height`, `--slider-vertical-min-height` |
| `--window-padding-size` | `--control-padding`, `--control-padding-tight`, `--control-padding-narrow`, `--control-padding-loose`, `--control-padding-wide`, `--window-frame-inset`, `--window-frame-inset-whole`, `--window-resize-inset`, `--layout-focus-gap`, `--quick-time-volume-track-inset`, `--menu-item-padding-inline`, `--tab-large-padding-top`, `--window-title-cap-offset`, `--menu-sub-menu-offset-block`, `--menu-sub-menu-offset-inline`, `--picker-layout-gap`, `--tab-gap`, `--tab-padding-inline`, `--tab-small-padding-inline`, `--tab-large-padding-inline`, `--startup-screen-panel-gap`, `--startup-screen-panel-padding-block`, `--startup-screen-panel-padding-inline`, `--startup-screen-extensions-inset`, `--slider-tick-length`, `--window-frame-body-padding` (and the four window contents chrome heights and `--window-max-height-reserve`) |
| `--window-border-size` | `--control-frame-width`, `--control-bevel-sm`, `--control-bevel-md`, `--control-bevel-lg`, `--button-default-ring`, `--edit-field-height`, `--help-button-height`, `--focus-ring-width`, `--focus-ring-inset`, `--control-corner-radius`, `--window-shadow-offset`, `--slider-thumb-corner-radius`, `--quick-time-undocked-video-inset`, `--text-editor-height-inset` (and `--window-zoom-margin`, `--window-resize-inset`, `--window-utility-control-box-size`, `--window-modal-contents-chrome-height`) |
| `--window-scrollbar-size` | `--window-scrollbar-arrow-size` |
| `--window-title-bar-height` | `--window-modal-contents-chrome-height` |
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
  desktop, so it renders outside the element that carries the theme;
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
  reducers compute from `getThemeVars(theme, packageId)` (the draft's
  `Appearance.packageId`).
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
the list ends at these 48 sites over 14 files, the sites kept on purpose
(Part G), the H-R7 and H-R21 geometry and the button spacing scale:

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
- Platinum's `_MenuBar.scss`, the two `window-border-size × n` in its
  `corner-layers()` helper: the screen's rounded corners over the menu
  bar's ends, Mac OS 8.5's pixels, one-pixel runs placed and sized on the
  border's grid inside `classicy-px-rect` (H-R7), as System 7's corners.
- Platinum's `_ProgressBar.scss`, the one `progress-bar-pixel × n` in its
  `px()` helper: the determinate bar drawn pixel for pixel from Mac OS
  8.5's startup screen (the 8.5 audit's F12), the end line and the
  track's two shadow columns after the fill and the end's shading
  columns, one-pixel columns on the bar's grid (H-R7), as the slider's.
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
- Platinum's `_marks.scss`, the `menu-mark-pixel × n` and the
  `checkbox-pixel × n` in its `px()` helper: Charcoal 12's menu check and
  diamond from Mac OS 8.1, and the checkbox's check, mixed dash and X from
  HIGOS8 Figure 2-8 (story 0225-ci7), one-pixel rectangles on each
  art's grid inside
  `classicy-px-rect` (H-R7), as System 7's.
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

A menu item that stands for user data sets `analyticsPrivate: true`
(`ClassicyMenuItem`): its `hover` and `selected` events then carry only its
`id`, `disabled`, `event` and `childrenCount`, so give it an id free of that
data too. The Apple menu's Recent Applications and Recent Documents items do
(§11, "Recent Items").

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
**The provider's reducer is pure** (`classicySoundStateReducer`; React calls
a reducer twice in StrictMode): the plays and stops (`ClassicySoundPlay`,
`…PlayInterrupt`, `…PlayError`, `ClassicyAlertSound`, `ClassicySoundStop`;
`isClassicySoundCommand`) are queued in the state's `commands`, each with
the mute, alert sound and levels it was queued under (`policy`: a play
followed by a mute in one batch still plays), and `ClassicySoundLoad` only
records the pack to play (`packId`, `pack`, `sprites`, `fallbackPackId`).
`ClassicySoundManagerProvider` builds the players in an effect
(`buildClassicySoundPlayers`, one Howl per pack, kept across StrictMode's
rehearsal unmount and unloaded, if the player has `unload`
(`unloadClassicySoundPlayer`), a tick after a real unmount; they reach the state as `soundPlayer`/`fallbackPlayer`
through `ClassicySoundSetPlayers`), sets each new player's gain, then runs
each queued command once on the state's players (`runClassicySoundCommand`,
then `ClassicySoundCommandsRun { through }`), so an alert keeps system gain
× alert volume even when it plays in the commit its player arrives. A
command queued before the players for the state's pack are set (a child's
mount effect) waits for them. `ClassicySoundSet { soundPlayer }` sets a
player of the host's own, which the commands then play on; the provider's
own players for the same pack leave it in place (`hostPlayerPackId`), also
when it was set from a child's mount effect, before they were built, and
the next load of another pack replaces it, as it always did, and forgets
it, so coming back to its pack plays on the provider's player for that
pack. The seed
(`seedClassicySoundState`) builds no player and returns its start state
without a window; the provider reads the persisted alert sound and volume
into it at once. Where the environment plays no audio at all (Howler's
`noAudio`, or none of the formats Howler knows: jsdom, a browser with
audio disabled; `classicyAudioAvailable`), no Howl is built
(`createSoundPlayer` returns `null`), sounds play nothing, and one `info`
entry per page (`ClassicySoundManager`, "Sound is unavailable here…") says
so, where a Howl would have logged "Failed to load audio sprite … No codec
support" as an error for every load. Where audio works, every pack gets its
Howl, so a pack whose own sources fail (an ogg-only pack where ogg does not
play, a `blob:` or extensionless URL, a missing file) logs that error, per
pack.
**Deprecated: `ClassicySoundStateEventReducer` and `seedSoundState`.** They
keep their old behavior for a provider of the host's own
(`useReducer(ClassicySoundStateEventReducer, initialPlayer, (b) =>
seedSoundState(b, packId, muted))` with the exported contexts) and for
direct callers: a pack load builds the players (unloading the one it
replaces), a play or stop runs at once, and the returned state holds no
queued commands. They play and build twice under StrictMode, as they always
did; move to `ClassicySoundManagerProvider`.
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
alerts, else the first) and `resolveClassicyAlertSound(pack, stored)` (the
stored choice or Platinum's default when no pack is known).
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

- `ClassicySoundPack` is `{ id, name, packageId?, src: string[], sprite, alerts?, defaultAlert? }`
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
| `registerAppleGuideTopic(topic: HelpTopic)` | Add help topics to Apple Guide; open one programmatically by dispatching the exported `APPLE_GUIDE_SHOW_TOPIC_EVENT` action type; `getAppleGuideTopic(id)` reads back, `listAppleGuideTopics()` lists them all. A topic's window opens as Mac OS 8.1 opens a guide (Infinite Mac, 640×480 and 1024×768; About Help measured): a windoid (`windowType="utility"`: the thin drag bar with no title, drawn by the package) sized by its content, whose content area is `appleGuide.contentWidth` (341) wide and as tall as the page it shows (Mac OS 8.5: the header, the body fitted to the page's lines and the footer; 8.1's About Help page, six lines, is 146, and 8.1's windoid frame makes that window 349 × 164), so a page never scrolls and turning one grows or shrinks the window upward, its bottom-left corner fixed (8.5's Apple Video Player Guide: 245, 114 and 240 rows), at `windowLeft` (6) from the left of the desktop it opens in, its bottom `windowBottom` (21) above that desktop's bottom (`initialPosition` `[left, { bottom }]`), which at the Control Strip's own place puts it a few pixels under the strip's top as 8.1 draws it (8.1 does not follow a moved strip). Inside, at 8.1's scale: a 23 px header, the body's 12 px text on a 14 px line pitch (a blank line between paragraphs, bullets hanging at the text's margin), a 1 px rule and a 25 px footer holding the pager (the guide's own `appleGuide.pager*` sizes, 58 × 19 by the knobs; the `pager` family is every other pager's); the lines, fills and marks are each package's (`components/_AppleGuide.scss`: Platinum draws 8.1's windoid frame on whole pixels (the bar's boxes kept to its 10 rows), rolled up to its whole drag bar and frame (14 rows, then the shadow), and its frame's rows and columns, the header and footer bands and the 57 × 19 pager pixel for pixel against 8.1's About Help in Chromium and Firefox, but for the text: the disabled arrows as 8.1's 1-bit triangles, each pixel a solid box shadow, since Chromium dithers gradients; the page cell's #555555 corner pixel and the footer band's face-colored corners drawn over their lines; the header's #777777 rule). A page never scrolls: the window grows to it. Write each to the body's line budget, `appleGuidePanelLines(theme)` (the `appleGuide.panelLines` knob, six, the lines of 8.1's About Help page; exported, with `appleGuideListPanels`, from `AppleGuidePanels.tsx`); a topic whose pages follow live state gives `usePages`, a hook returning them, called while its window renders (the reducer then holds only the page's start; the window shows the last page when the list gets shorter), and splits a list with `appleGuideListPanels({ lead, items, empty, lines, last? })` (`AppleGuideListPanelsOptions`: the lead and as many one-line items as fit under it, then a panel's worth each, the topic's last panel keeping two rows for "- End -"; each item is kept to one line by the `appleGuideLine` class it puts on it), as the Keyboard Shortcuts topic does. A topic registered or re-registered while its window is open shows there at once (`subscribeAppleGuideTopics(listener)` is the registry's listener), its pages mounted afresh, so a static topic may replace a live one and the reverse. It reopens where the user left it, as 8.1's does (its record's place, given to the window as numbers); a record saved at the old 700 × 322 is forgotten on load (`migrateClassicyState`) |
| `registerClassicyScreenSaver(def)` | Add screensavers to the idle-activated Screen Saver extension, offered under the Appearance Packages `def.packages` names (see "Screen savers" below) |
| `registerClassicyLogSink(sink)` | Receive Classicy's logs, errors, and crash reports in the host app (see "Logging & diagnostics" below) |
| `ClassicyMenuBarExtension` | Add menu bar items (see §4.5) |
| `registerClassicyRecentItemsSource({ id, kind, list, subscribe? })` | Add a host's own recent items to the Apple menu's Recent Applications or Recent Documents, merged with the remembered ones by time (see "Recent Items" below) |
| `registerClassicyFindSource({ id, name, icon?, search })` | Make a host's own content findable: Find File lists the source as a channel on its Search Internet tab and calls `search(words, { signal })`, a promise of `{ name, kind, icon?, open }` results (see "Find File and search sources" below) |
| `classicyEditCommands`, `ensureEditTracker` | Programmatic Undo/Cut/Copy/Paste/Clear/Select All acting on the last-focused text field (native editing + Clipboard API); this is what `useClassicyEditMenu` uses — call directly from custom menus/toolbars |
| `useFinderFolderSize`, `FinderContext` | Finder integration points |
| `useClassicyCursor()` | Platinum cursor management |
| `mergeClassicyState(base, overrides)`, `DefaultAppManagerState`, `sanitizeStateForPersistence` | Building custom `defaultState` for the provider |
| `wasHydratedFromStorage()`, `startAppManagerPersistence()`, `stopAppManagerPersistence()` | Persistence lifecycle control (tests, SSR, demos) |
| `resetStartupScreenSession()` (+ `hasShownStartupScreenThisSession`, `markStartupScreenShownThisSession`) | The startup screen shows once per browser session; reset in tests/demos |

**Keyboard Shortcuts topic** (`AppleGuideKeyboardShortcuts.tsx`, id `KEYBOARD_SHORTCUTS_TOPIC_ID`, opened by Help ▸ Keyboard Shortcuts). Topics need no API change to be live: a page is a `ReactNode`, so a page that is a component reads the store when it renders. This topic has three such pages: why Control (⌃) and Option (⌥) stand in for Command (the browser keeps ⌘, except the editing commands, which keep the browser's own keys and are listed marked "the browser's own", Ctrl on Windows and Linux); the items of the front application's menus that carry a `keyboardShortcut` (`Desktop.appMenu`, which a modal without menus of its own leaves in place, so the page keeps listing them while a dialog or alert is up; §4.5, "The bar under a modal"); and the system's (the Apple menu's `systemMenu` items, the standard Help menu's own items and extension `globalShortcuts`, listed by their optional `title`, else the extension's name). Titles are entity-decoded. `collectShortcutEntries(items)` is the exported walker.

**The front application** is `frontAppIdOf` (`ClassicyFrontAppId.ts`, store-free) / `useFrontAppId` (`ClassicyFrontApp.ts`): the focused app, except an extension that holds focus with no menu-publishing window, or an app that is not open (a state saved before the focus refused one), when it is the most recently focused open, shown non-extension app (`lastFocusedAt`), else Finder. No path focuses an app that is not open: `markAppFocused` and `focusWindow` leave the focus where it is. An extension window that publishes no menus (Apple Guide's) is a **floating window** (`isFloatingExtensionWindow`): `focusWindow` marks it active (a topic's first open included, before its window registers) but leaves `focusedAppId`, the front app's windows (they stay active), `Desktop.appMenu`, chords and keyboard alone, and `deFocusApps` keeps it active, as floating windows sit "on top of other document windows" of the active app (HIGOS7 p. 145, Figure 5-13). Typing stays with the front app's window: plain typing reaches the front app wherever DOM focus is, the Assistant and a clicked guide button included; only Enter and Space aimed at an interactive control of another window (`isActivationKeyAimedAtOtherWindowControl`) are kept from the front app's listeners, and a key a control consumes (`defaultPrevented`) is skipped by them. Activating an extension that has no document window to restore (`focusApp`: `ClassicyApp`'s container click, `ClassicyAppActivate`, `ClassicyAppFocus`) raises its most recent open window through `focusWindow` (floating, when menuless) and never marks the extension focused, so a click in a floating utility window (the Application Switcher's palette, §4.12) leaves the front app's window focused. A modal window or alert never floats, whichever app owns it: it keeps its modal band and takes the keyboard while the bar stays with the front app (its menus kept and dimmed, as under any modal: §4.5, "The bar under a modal"), and closing a window over it hands focus back to the dialog still open under it (the extension's most recent open modal), else to the extension's own menu window, else to the front application. Floating windows draw in one shared stacking context, the floating layer (`#classicy-floating-layer`, `ClassicyFloatingLayer`: an element of `ClassicyDesktop`'s own tree, so there is one per desktop, it exists before any floating window renders (a topic open at a reload included) and a server render touches no DOM; a full-size, pointer-transparent layer at z-index 356 (`CLASSICY_FLOATING_LAYER_Z_INDEX`): above the palettes and the Control Strip, 355, as Mac OS 8.5 draws its Application Switcher palette dropped over the strip, and under the modal bands and every other system layer, and at 99998 while any modal is up, over the dialog or alert, as 8.1 draws Apple Guide): every extension's floating windows portal into it and stack there by recency with z-indices 1..N (`zOrder` rank), so any number of topics or extensions stack correctly, a click raises the clicked one, and a raise moves no node in the DOM (a move resets scroll offsets, blurs focus and can drop the click in flight). A window rendered with no desktop around it (a story or a test) finds or appends a layer of its own under its root, once. With an extension in front, Hide and Hide Others are dimmed. An extension window that does publish menus is an ordinary window of the front application (the bar, the Application menu's entry and the chord scope all name it). The menu bar, Application menu (its ✓ and the Notification Manager's ◆), chord registration, the dispatcher's app scope, `ClassicyDesktop`'s bar-ownership effect, the window layer, the Notification Manager (which app hosts its alert, and which app "comes forward" to take its requests down, §4.11) and the Application Switcher (the palette's held-down button and where the chord starts, §4.12; its palette is itself a floating window) all read the front app; Hide hands the bar on from it either way.

A **windowless front app keeps its menu bar** (Mac OS): `ClassicyApp`'s optional `windowlessMenu` prop is published to `Desktop.appMenu` while the app is the front application with no open document window (a dialog, alert or palette does not count, so the menus stay the bar's under them, dimmed under a modal; SimpleText: File, Edit and Help; closing its last window opens no other, and it opens a new untitled window on launch and when opened again with no window, its `onReopen`).

**Layer order** (z-index of `.classicyWindow` and the system layers sharing the desktop's stacking context): the desktop's selection rectangle 15 (under every window, §7), background windows 20, front app's inactive windows 150, active document 300, palettes 350, Control Strip 355, **the floating layer 356 (extension windows, stacked 1..N inside it; above the Control Strip, as Mac OS 8.5 draws its Application Switcher palette over the strip: `platinum-85-switcher-over-strip.png`; 99998 while a modal is up)**, modal scrim 360, modal band 370, a window's drag outline and grow image 400 (§4.1), menu bar and raised icons 500, contextual menu 900, zoom rectangles 1000 (§4.1), crash screen 2000, menus and pop-up lists 5000 (the menu bar's 99999 while a modal is up), drag ghost 99000, error scrim 99996, red band 99997, the floating layer over a modal 99998, desktop dialogs' overlay 99999 (it takes no pointer: its alerts portal out of it), balloon help, startup and boot 100000, Screen Saver 100001, QuickTime full screen 999999 (§4.5, "The bar under a modal").

**The standard Help menu** is built by one hook, `useClassicyStandardHelpMenu` (`ClassicyStandardHelpMenu.ts`), for the screen bar and each window's own bar (`ClassicyWindowMenuBar`, window placement). In three groups divided as HIGOS8 Figure 4-2 and HIGOS7 Figure 4-88 divide them: the About item; Show/Hide Balloons (⌥H, `BALLOON_HELP_SHORTCUT`); Keyboard Shortcuts, then the app's `useClassicyHelpMenu` items and the items of any top-level "Help" menu the app publishes in `appMenu` (Finder did; the bar draws one Help menu, and a divider left at an end is trimmed). The About item's wording is the active package's `helpMenu.aboutTitle` (Platinum "About Help", HIGOS8 Figure 4-2; System 7 "About Balloon Help…", HIGOS7 Figure 4-88; absent, "About Balloon Help…"). An extension's `ClassicyGlobalShortcut` takes an optional `title`, which the topic shows.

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
them by in 3.0 (import them from the Platinum package now). The "Screen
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

### Recent Items (Apple Menu Options)

The Apple menu lists **Recent Applications** and **Recent Documents**, and the
**Apple Menu Options** control panel (`AppleMenuOptions.app`, in
`ClassicyControlPanels`; `src/SystemFolder/ControlPanels/AppleMenuOptions/`)
turns them on and off and sets how many items each remembers. Story 0226-a6f.
Reference, observed on Infinite Mac (Mac OS 8.1, System 7.5.3, Mac OS 8.5):
the panel's "Recent Items" group, "Remember recently used items" (on),
Documents 10, Applications 10 (each 0–99; 999 typed is stored as 99); the
fields dim and empty while the box is off. A count is set when its field is
left, on Return, or when the panel closes, never per keystroke (a smaller
count forgets the items past it, and "15" typed over "10" passes through
"1"); a field left empty or not a number shows the stored count again.

**Behavior change for every host: the Apple menu is alphabetical.** The
Apple menu's items after the About section are now listed in alphabetical
order (HIG7 p.98, "They appear in alphabetical order in the menu", and all
three observed systems), the two Recent entries among them; before, they
were in the order the apps mounted. A host that wants items kept apart puts
them in their own group: each group a divider (`{ id: "spacer" }`) starts is
sorted on its own, and a system menu with no divider is left as it is.

**Turning Recent Items off** (it is on for every host, and keeps the user's
history in `localStorage` with the rest of the desktop): seed it off in the
provider's `defaultState`, `defaultState={{ System: { Manager: { Desktop: {
recentItems: { enabled: false } } } } }}` (merged over the defaults, so the
counts stay 10; like every seed, applied only when nothing was hydrated from
`localStorage`, so a returning user keeps what they chose), or dispatch
`ClassicyDesktopRecentItemsSetEnabled { enabled: false }` (trusted only),
which also forgets every item. The Apple menu then has no Recent
entries; the control panel stays, and the user can turn it back on.

**What is remembered** (`src/SystemFolder/SystemResources/RecentItems/ClassicyRecentItems.ts`,
store-free, called by the kernel):

- An **application** each time `openApp` opens one that is really there:
  its `ClassicyApp` is mounted (`isClassicyAppMounted`) and the store holds
  its record. So `ClassicyAppOpen` (the Apple menu, the Control Strip, a
  HyperCard script), a desktop icon (`ClassicyDesktopIconOpen`), a Finder
  app shortcut and a document that opens its app all count, while an id
  nothing mounted (a stack script's invention, a removed app's saved record)
  never does, however often it is opened, trusted or not. Only an app the
  user can find, on the desktop or in the Applications folder (it has an
  `app_shortcut` icon record, which `ClassicyApp` registers for either) or
  in the Apple menu (`addSystemMenu`): an app with none of the three (Web
  Viewer, opened only by its pages) is never listed, since chosen on its
  own it would have nothing to show. Never the Finder, an extension, or an
  app whose manifest says `controlPanel: true` (the Mac remembered
  applications; a control panel opened from the Apple menu was not added). It is remembered by its **internal** name; the menu shows the name
  its record holds now, by the active package's display name (§8, "App
  display overrides").
- A **document** each time one is opened, through the one helper
  `recordClassicyRecentDocument(ds, path)`, which remembers a path only when
  it names a file in the desktop's file system (`isClassicyRecentDocumentPath`:
  an entry that is not a folder or disk, read with `peekClassicyFileSystemEntry`,
  which looks at the live tree without building a file system), the one the
  provider's `fileSystemStorageKey` names (default `"classicyStorage"`; §1
  provider props), as the Finder, the apps and the Recent Documents menu all
  read it. So a
  generic-queue `path` that is a URL or a key is queued as before but not
  remembered. The opens that record: the Finder's routing
  (`ClassicyAppFinderOpenFile` → `routeClassicyAppOpenFile`, an app's own
  OpenFile case when its trust permits it; a QuickTime document the Finder
  hands to Movie Player), the generic `ClassicyApp${name}OpenFile` queue
  (`data.openFiles`; SimpleText's File ▸ Open… and HyperCard's Open Stack…
  use it), the apps' own actions (`ClassicyAppPDFViewerOpenFile`,
  `ClassicyAppPictureViewerOpenFile`, `ClassicyAppMoviePlayerOpenFile`, a path
  given to their `OpenDocument`/`OpenDocuments`, never a URL document, and
  `ClassicyAppHyperCardOpenStack` with a `stackSource` path), and the Open
  dialog: `ClassicyFileDialog` (Standard File) dispatches
  `ClassicyDesktopRecentItemsRecordDocument { path }` for each chosen file of
  the Classicy file system before calling `onOpenFunc`. So **a file chosen in
  any app's Open dialog is a recent document**, a host app's
  `ClassicyFileOpenDialog` included, whatever the app then does with it, as
  every file chosen in Standard File was on the Mac. `ClassicyFileInput`
  records nothing: it picks files from the host computer (the browser's own
  picker), which are not in the Classicy file system. A host app that opens
  documents by its own action calls `openApp(ds, id, name, icon, { document:
  path })`, or `recordClassicyRecentDocument(ds, path)`.
- Each use moves the item to the front; one per app or path; the oldest past
  the count is forgotten. `ClassicyAppFinderPathsMoved` moves a document's
  path with it (a moved document, or one in a moved folder), as the Mac's
  aliases followed their originals, **into the Trash too**, and back out on
  Restore. Choosing a document whose original is in the Trash draws the
  Finder's alert, "The alias “<name>” could not be opened, because the
  original item is in the trash.", opens nothing, and keeps the item (Mac OS
  8.1, observed); Restore makes it open again, Empty Trash makes it missing.

**Opening and quitting an app** (`ClassicyAppHelpers.ts`). Mac OS 8.1,
observed on Infinite Mac: a document launching SimpleText shows that
document alone; quitting with a document open and relaunching shows a new
untitled window only.

- `openApp(ds, appId, name, icon, options?)` (§2 helpers) opens an app
  **plainly**. An app already running with a window open only comes forward
  (`focusApp`), its windows as they were and a closed one left closed, as
  Mac OS 8.1's Process Manager activates a running application (the Apple
  menu's Find File leaves a closed Find window closed behind Items Found;
  finder fix round, finding 17). Otherwise it reopens every window it
  closed whose `ClassicyWindow` is mounted (`ClassicyMountedWindows.internal.ts`); a window that is not
  mounted (its app was quit, or the document it showed closed) reopens itself
  if and when it mounts (`ClassicyWindowOpen` on a closed record), so no
  window record ever reads open with nothing on screen. A plain open of an app
  **already running** with no window open afterward is Finder 8's reopen
  (TN1102, https://developer.apple.com/library/archive/technotes/tn/tn1102.html;
  never during its launch or for a document's open): `openApp` counts it
  (`reopened`, session state, cleared by a quit) and `ClassicyApp`'s `onReopen` shows a window as on launch
  (SimpleText: a new untitled window, as Mac OS 8.1's SimpleText did when
  chosen again with every window closed); an app without `onReopen` just
  comes to the front, its `windowlessMenu` in the bar.
- With `options.document` (a path) or `options.windows` (ids), it opens the
  app **for a document**: only the document's windows reopen and come to the
  front (`` `${appId}_file_${document}` ``, which `classicyDocumentWindowId`
  builds, and the ids in `windows`), and every other window the app closed
  stays closed. When this launches the app (it was not open, and its
  `ClassicyApp` is mounted), the windows that mount with the launch are held
  to the same rule (`launchedFor`, `mayClassicyWindowReopen`, read by
  `ClassicyWindowOpen`), except a modal window (a dialog the document's
  opening shows, such as a HyperCard stack's `answer`) and a utility window
  (a palette, such as HyperCard's Tools and Info), which always open: after
  a quit, or on a first launch, a document open shows only that document and
  its dialogs and palettes, never a main window or one the user closed.
  `ClassicyApp` ends the launch once those windows have registered
  (`ClassicyAppLaunchSettled`, `settleAppLaunch`). If none of the windows
  the hold applies to opened (the launch named none the app draws: a host
  showing its documents in a window of its own; a dialog or palette that
  opened does not count), the end **fails open**: every mounted window
  reopens, as on a plain launch, so the app is never left in front with
  nothing on screen but a palette. The end also fronts the window the app last had in
  front when none is. `launching` and `launchedFor` are session state,
  stripped on save.
- `closeApp` (Quit) closes the app's windows and its documents: it empties
  `data.openFiles`, and runs the app's quit handler for documents kept
  elsewhere (`registerClassicyAppQuitHandler`, internal: Web Viewer's
  `openUrls`, HyperCard's `openStacks` and `activeStackId`; a stack's edit
  session stays, and HyperCard's Quit asks about it first; reopened, the
  stack shows its Tools and Info palettes again). So a later launch never
  brings back a document the app had open before it quit. On a plain
  relaunch Movie Player and Picture Viewer load their sample again, as on
  their first launch (the check restarts on every launch, a Quit and a
  relaunch in one tick included); HyperCard shows its empty window;
  SimpleText a new untitled window. **PDF Viewer** opens only documents and
  has no window without one, so a launch that opens none shows its Open
  dialog (a Quit and a relaunch in one tick included: it reads the launch's
  `launching` mark), and so does opening it again while it runs with no
  window (`onReopen`, Finder 8's reopen). With no document (Cancel in that
  dialog, its last document closed, or a saved session that left it open
  with none) it keeps running with no window, its File (Open…, Quit) and
  Help menus in the bar (`windowlessMenu`), as a Mac application with every
  window closed does. (Story 0226-a6f had it quit there, while an app with
  no window had no menu bar to quit it from; re-review 3's N4, done when
  windowless menus arrived.)
- `ClassicyAppClose` is the immediate quit: it discards what the app has
  not saved. `requestClassicyAppQuit(appId)` (§2, "Quitting with unsaved
  work") quits as the app's File > Quit does, asking first.
- **SimpleText asks before it discards text** (Mac OS 8.1's SimpleText,
  observed): closing a window, or quitting (its File > Quit, or
  `requestClassicyAppQuit`), with unsaved text (an untitled window typed in,
  a file edited since it was opened or saved) shows a caution alert, "Save
  changes to the document “<title>” before closing?" (the same words for a
  Quit; a new document is "untitled", as on 8.1), with **Don’t Save**,
  **Cancel** and **Save**, Save the default, in a movable modal dialog box's
  frame (gray, as 8.1 draws it: `ClassicyAlert`'s `dialogBox`). Cancel keeps
  the document, and stops the Quit; Save writes a file (an untitled one
  through the Save dialog, whose Cancel cancels the close; a Save As… chosen
  from the menu meanwhile is a Save As, which also answers the alert). A
  Quit asks about each unsaved document in turn, the front window first,
  closing each as it is answered, as the Mac did; Cancel leaves the rest
  open. Two paths SimpleText cannot ask on: a reload or closing the browser
  tab, where the browser's own confirmation asks instead (SimpleText
  registers a `beforeunload` handler while any document is unsaved), and a
  `ClassicyAppClose` dispatched from code, which quits at once and discards
  unsaved text (a host that wants the alert calls
  `requestClassicyAppQuit("SimpleText.app")`); one dispatched while the
  alert is up answers it Cancel and removes it (a request waiting on it
  resolves `false`), so it never reappears beside a relaunched SimpleText.

**The window-id convention** (a host app's document windows). The kernel
names a document's window `` `${appId}_file_${path}` ``. `ClassicyApp` draws
its own windows for `data.openFiles` under that id (`handlesOwnFiles`
`false`). What a host app does:

1. **Its documents on the generic queue, in windows it draws**
   (`handlesOwnFiles`, as SimpleText and PDF Viewer do): give the window it
   draws for a queued path the id `` `${appId}_file_${path}` ``
   (`classicyDocumentWindowId(appId, path)`), so a document open reopens and
   fronts that window only, and a document launch shows it alone; and
   dispatch `` `ClassicyApp${name}CloseFile` `` with the path when that
   window closes, so the path leaves the queue (the window unmounts, and the
   next open of the document queues it again and the window opens, in
   front).
2. **Its documents opened by its own action** (its reducer calls
   `openApp(ds, id, name, icon, { document: path })`): pass the ids of the
   windows that show the document too, `{ document: path, windows: [id] }`,
   as Movie Player, Picture Viewer (`moviePlayerWindowId`,
   `pictureViewerWindowId`), Web Viewer (`` `${appId}_url_${url}` ``) and
   HyperCard (`hypercard_main`) do. Then a document launch shows those
   windows alone.

A host that does neither still shows its documents. A document already
queued with no `` `${appId}_file_${path}` `` window makes the generic queue
reopen every window the app closed, as a plain open, so a closed window of
its own comes back; and a document launch that opens none of the app's
windows fails open, as above, so its windows open as on a plain launch.

State, persisted with the desktop (`System.Manager.Desktop.recentItems`,
`ClassicyStoreRecentItems`; `defaultClassicyRecentItemsState()` in the
default state; a state saved before it existed gets the defaults by the load
merge; `normalizeClassicyRecentItems` reads any stored shape, and a
`migrateClassicyState` step stores a malformed one normalized on load):

```ts
{ enabled: boolean, counts: { application: number, document: number },
  items: { kind: "application" | "document", appId?, path?, name, at }[] } // newest first
```

Actions (prefix `ClassicyDesktopRecentItems`, routed before `ClassicyDesktop*`,
so on the untrusted floor):

| Action | Payload | Effect |
|---|---|---|
| `ClassicyDesktopRecentItemsSetEnabled` | `{ enabled }` | Off removes both entries from the Apple menu and **forgets every item** (the Mac emptied its Recent folders); on again starts empty |
| `ClassicyDesktopRecentItemsSetCount` | `{ kind, count }` | Clamped to a whole number 0–99; items past it are forgotten |
| `ClassicyDesktopRecentItemsRecordDocument` | `{ path }` | Remember a document opened outside the reducers (the Open dialog), when `path` names a file |
| `ClassicyDesktopRecentItemsForget` | `{ kind, appId \| path }` | Forget one item |
| `ClassicyDesktopRecentItemsMissing` | `{ kind, appId \| path, name? }` | Forget it (when it is remembered) and show the Finder's alert: "The alias “<name>” could not be opened, because the original item could not be found." (Mac OS 8.1's wording, a stop alert with OK) |

**In the Apple menu** (`ClassicyRecentItemsMenu.ts`,
`useClassicyRecentItemsMenuItems`): each entry is drawn with its folder icon
(`system.folders.applications`, the Applications folder's art, which is the
Recent Applications folder's in the Mac OS 8.1 capture; and
`system.folders.recentDocuments`; System 7 shows its generic folder for both)
among the Apple menu's items, sorted as above
(`withClassicyRecentItemsMenuItems`). Its submenu lists the newest items up to
the count, **alphabetically, by name, without icons** (as all three systems
draw them). An empty one is dimmed with no submenu (the Mac opened the empty
folder; Classicy has none). Choosing a document opens it the way the Finder
would (`openClassicyFileSystemPath(fs, path, dispatch)`,
`SystemResources/File/ClassicyFileOpen.ts`: a folder or disk in a Finder
window, anything else through `ClassicyAppFinderOpenFile`; reusable by any
surface that opens a path it holds); choosing an application dispatches
`ClassicyAppOpen` with its record. A document no longer at its path, or an
application no longer mounted, draws the missing-alias alert and is dropped
(the Mac kept a broken alias, but the user could delete it from the Recent
folder; Classicy has none). The Mac's Recent Servers and the panel's Submenus
group are left out: Classicy has no file servers, and its Apple menu no
folders of its own.

**Host items**: `registerClassicyRecentItemsSource({ id, kind, list,
subscribe? })` (`ClassicyRecentItemsSources.ts`; returns the unregister;
registering an `id` again replaces it; `unregisterClassicyRecentItemsSource(id)`)
adds items such as recently viewed pages. `list()` returns `{ name, at (Date
or ms), key?, open?, appId?, path? }[]`, read whenever the menu bar draws; an
item opens by `open()` first (one that throws is logged and changes
nothing), else `path` (through the Finder), else `appId`; it is shown by its
own `name`, even when it names a known app. Its items merge with the
remembered ones **by time** under the same count, and one naming a
remembered document's path (or app id) meets it, the newer use winning;
items of two sources stay apart even when they share a `key`; Classicy never
stores them. One that cannot be opened draws the missing-alias alert, as its
own kind, and forgets nothing remembered. Pass `subscribe(onChange)` to
redraw an open menu when they change. An item with no name, time or opener,
and a `list` that throws, are skipped with one `ClassicyRecentItems` warning
per source.

**Analytics**: every Recent item in the menu carries
`ClassicyMenuItem.analyticsPrivate`, so its `hover`/`selected` payloads hold
only its id (`apple-recent-documents-3`), `disabled`, `event` and
`childrenCount`, never its name, icon or path; the alerts are
`analyticsExclude`. Any host menu item standing for user data can set the flag
too. (A document reopened from the menu opens its window as the Finder would,
and that window's *title* reaches GA as every window title does, §9.)

### Find File and search sources

**Find File** (`FindFile.app`, `src/SystemFolder/FindFile/`, mounted by
`ClassicyDesktop`, always on; story 0227-815) is Mac OS 8.1's: the Finder's
File ▸ Find… (**⌥F**; 8.1's ⌘F, HIG7 Table 4-3) on every Finder File menu,
the desktop's included, and an Apple-menu entry, launch it or bring it to
the front with its windows in their own order, Items Found still in front
when it was and a closed Find window left closed while Items Found is open,
as 8.1's ⌘F and Apple menu did (the Finder's Find…:
`ClassicyAppFindFileShowFind`; the Apple-menu entry: a plain
`ClassicyAppOpen`, which activates a running application as it is,
`openApp`); Find File's own File ▸
Find… brings the Find window itself forward (`findWindow: true`). Reference, observed on
Infinite Mac (Mac OS 8.0 and 8.1, the same Find File; System 7.5.3; and
Sherlock in Mac OS 8.5; HIGOS8 1997 Figure 1-2 draws the window). The
captures cited below are in `packages/appearance/platinum/resources/screenshots/find-file/`
(never published).

- **The Find window** (no title-bar icon, as 8.1's): "Find items [location]
  whose", then rows of [criterion] [operator] [value], More Choices (dimmed
  at ten rows), Fewer Choices (shown with two rows or more) and Find (the
  default; it reads Stop while a search runs, every control dims,
  "Items Found:N" counts what it has found so far beside Stop, and the
  asynchronous arrows spin after "whose" (`ClassicyProgressBar`'s
  `chasingArrows`, HIGOS8 p.53), as 8.1's do,
  `81-contents-searching-count.png`). The location pop-up: on all
  disks, on local disks (the default), on the desktop (the Desktop Folder
  itself and what is in it: 8.1 listed the Desktop Folder too,
  `81-within-2-months-of-09-22-desktop-folder-only.png`), in the Finder
  selection (`selection`, below), then on each disk by name. 8.1's "on
  mounted servers" (dimmed with none mounted) is left out, Classicy having
  no file servers. The pop-up's choices stay out of analytics
  (`analyticsPrivate`: they name the user's disks). It is kept across launches (`data.location`,
  `ClassicyAppFindFileSetLocation`), except the Finder selection, which a
  launch turns to "on all disks" (8.1 relaunched that way with a folder
  still selected); the rows start again as one empty name row.
- **In the Finder selection** (Mac OS 8.1, observed on Infinite Mac in the
  feature-review integration): it searches each folder or disk the Finder
  has selected, the folder itself and everything inside it at any depth,
  and nothing beside it ("games" with Games selected found Games and four
  items in it, not the "Alt Games" a search of the local disks found;
  System 7.5.3's Find File offers the same choice and found the same five,
  so both packages show it); a
  selected disk is searched as "on" that disk is, its Trash items
  included, and the selected Trash as the Trash; a selected file is left
  out (8.1 did not find Scrapbook File beside the Fonts folder), so with
  only files, or nothing, selected the choice is dimmed (the pop-up's
  dimmed item, `ClassicyPopUpMenuOption.disabled`). The selection is read
  when Find is clicked; with no folder left selected then, Find searches
  every disk and the choice becomes "on all disks" (8.1 did both), which
  the pop-up shows as soon as the selection empties. "The Finder
  selection" is the selection of the place the user acted in last, a
  Finder window or the desktop, that still selects something
  (`ClassicyFinderSelection.internal.ts`, `getClassicyFinderSelection`):
  8.1 had one selection, wherever it was made last (a folder opened from
  its window stayed the selection while its new window came forward, and
  Find File searched it), so the place acted in last was always the one
  searched; Classicy, which keeps a selection in each window and one on
  the desktop, takes the place whose selection changed last or that was
  acted in again since: a click on the item already selected
  (`ClassicyFileBrowser`'s `onSelectionTouch`), a window becoming the
  focused one, or a click on the desktop itself or one of its icons (the
  icon already selected and the contextual click included; read from the
  click in the capture phase, never inferred from "the Finder in front
  with no window focused", which is also the passing state while a window
  Find File opens has not mounted) touch it
  (`touchClassicyFinderWindowSelection`,
  `touchClassicyFinderDesktopSelection`), a place selecting nothing being
  passed over. A click on the bare desktop empties the desktop's
  selection only: a window's still-highlighted selection stays the Finder
  selection, where 8.1's one selection emptied (Classicy draws every
  window's selection). Each Finder window publishes its
  `ClassicyFileBrowser`'s `onSelectionChange` (an item that left the
  folder, trashed or moved, drops out of it, in either view), and the
  Finder the desktop's selected icons' paths (an app shortcut is no item),
  session only: never in the store, a snapshot or localStorage, a
  window's going with the window. `classicyFindSelectionFolders(fs,
  paths)` names what a selection searches; `searchClassicyFileSystem`
  takes `location: "selection"` with `selection: paths`. More Choices adds the first criterion no row uses (8.1: name, then
  size, then kind; after a row of size, name).
- **Criteria and operators** (`CLASSICY_FIND_CRITERIA`,
  `ClassicyFindCriteria.ts`; every row must match):

  | Criterion | Operators | Value | Classicy reads |
  |---|---|---|---|
  | name | contains, starts with, ends with, is, is not, doesn't contain | text (case ignored) | the item's name |
  | size | is less than, is greater than | K (128) | files only: a size Classicy holds answers at once (`_data`'s length, a recorded `_size`); any other (compressed `_data`, a `_url` file's HEAD request, `fs.size`) is read only for a file every other row matched, a few at a time, under the search's signal; one that cannot be read is not asked again while Find File runs |
  | kind | is, is not | alias, application, clipping file, control panel, document, extension, folder, font, letter, sound, stationery | `classicyFindKindOf`: a folder or disk is a folder, a shortcut an alias, an app shortcut an application, an extension an extension, audio (or a QuickTime file of format Audio) a sound, any other file a document; Classicy has no clipping files, control panel files, fonts, letters or stationery |
  | label | is, is not | None, Essential, Hot, In Progress, Cool, Personal, Project 1, Project 2 | `_label`, when it is one of the seven, else None |
  | date created, date modified | is, is before, is after, is not, is within 1/2/3 days of, 1/2/3 weeks of, 1/2/3/6 months of | a day (today on Classicy's clock) | `_createdOn` / `_modifiedOn`, by day in the clock's zone; an item without the date matches none. "Is within N of" a day D, as 8.1 measured it (below): N days is D−N through D+N; a week counts 7 days and a month 31 (not calendar months), with one day more before D than after it: N weeks is D−7N−1 through D+7N, N months D−31N−1 through D+31N |
  | version | is, is not | text | `_version` |
  | comments | contain, do not contain | text | `_comments` |
  | lock attribute | is | locked, unlocked | files only: `_readOnly` |
  | folder attribute | is, is not | empty, shared, mounted | folders only: empty is no visible item; none is shared or mounted |
  | file type | is, is not | text | `_type` (`text_file`, `pdf`, …) |
  | creator | is, is not | text | `_creator` |
  | contents (Option) | contain, do not contain | text (case ignored) | files only: their `_data`, inflated when it is gzip + base64url (`compressToBase64`) and read as UTF-8, else read as text (a note that merely begins "H4sI" is text), only for a file every other row matched, a few at a time, under the search's signal; at most its first `CLASSICY_FIND_CONTENTS_LIMIT` (5 MiB: Classicy keeps its tree in localStorage, 5 MiB per origin in every browser, MDN "Storage quotas and eviction criteria", so no plain stored file is longer; a compressed one is inflated chunk by chunk and cut there), the inflation ending as soon as the signal aborts; the read phase yields to the event loop every 8 ms; a `_url` file's contents are never fetched, so it matches neither operator; an empty value matches every file with data |
  | name/icon lock (Option) | is | locked, unlocked | `_nameLocked` |
  | visibility (Option) | is | invisible, visible | `_invisible` |

  The last three are 8.1's hidden criteria: they are listed only when the
  criterion pop-up is opened with Option held (or the row already uses one,
  `81-criteria-popup-option-row-keeps-hidden.png`). Contents is 8.1's
  (`81-contents-operators.png`): it ignored case ("infinite macintosh"
  found the Stickies file, `81-contents-found-case-insensitive.png`), found
  no folder ("do not contain zzq" on a desktop of folders found none,
  `81-contents-do-not-contain-no-folders.png`), refused no empty value and
  matched a file with it (`81-contents-empty-*.png`). 8.1's fourth, custom
  icon, is left out: an entry's `_icon` is how every special folder is
  drawn, so "custom" has no meaning. "Is within N of" was measured on 8.1
  with three folders modified 11/24/26, searched on the desktop: 1 day of
  11/23 and 11/25 found them, of 11/22 and 11/26 did not; 1 week of 12/2
  found them (8 days after) and of 11/16 did not (8 days before); 2 weeks
  of 12/9 found them, of 12/10 and 11/9 did not; 1 month of 12/26 and 10/24
  found them, of 12/27 and 10/23 did not; 2 months of 9/23 and 6 months of
  5/22 found them (62 and 186 days), of 9/22 and 5/21 did not
  (`81-within-*.png`). The other spans follow the same rule. Find refuses, with 8.1's
  caution alert and words, an empty name ("Please enter a name before
  searching."), and kind is folder with a size or a lock row ("You have
  asked to search for items which are folders, but also specified a file
  size. …", "… a lock status. Only files can be locked. …";
  `classicyFindCriteriaProblem`).
- **What is searched** (`searchClassicyFileSystem(fs, { location, criteria,
  signal, timeZoneOffsetMinutes, onProgress?, memory? })`, async, abortable,
  yielding every 250 items; `onProgress(n)` counts the items found so far):
  it checks every row that needs no read first, then reads a size or
  contents only for the items that passed them, at most four reads at once
  across the session, under `signal`; a name search over files behind URLs
  makes no request at all. Results carry a `size` only when a size row read
  it. The live shared tree of the desktop's `fileSystemStorageKey`
  (`useClassicyFileSystem()`), under the disks (and the Trash, its items
  under the disk they came from, `_trashedFrom`), the Desktop Folder, or
  one disk. An invisible item is never found unless a visibility row asks
  for it (8.1 found Desktop DB only that way), but the search looks inside
  invisible folders (8.1 found an item in the Trash). Classicy's Desktop
  Folder is invisible only to keep it out of Finder windows; it counts as
  visible, as the Mac's is. Disks themselves are never results.
- **Items Found** (`FindFile.app_results`, no title-bar icon): one window,
  reused by each search (results replace the last; "No items were found."
  is a note alert and leaves the last results as they were; a search that
  fails is logged and told in a stop alert, "The search could not be
  completed because an unexpected error occurred.", HIG7 pp.196 and 310).
  The list (Name, Size, Kind, Last Modified; sorted by name, the first item
  selected, its name highlighted as the Finder's list view does, the list
  holding the keyboard) over the path pane, the selected item under its
  disk and folders, indented, with icons (double-click one to open it; an
  item in the Trash sits under its disk's Trash, "Macintosh HD › Trash ›
  item", as on 8.1); then "Found N Items" ("Found 1 Item"). The list draws
  only the rows in view (`ClassicyTable`'s `windowed`), reads a file's size
  as its row is drawn (all of them when sorted by size), and draws nothing
  again for a keystroke in the Find window or a write elsewhere in the tree
  (it is memoized; a row whose item draws the same keeps its object): in
  jsdom, 2,000 results opened in 0.8 s instead of 3.1 s, with 60 rows drawn
  instead of 2,000, a keystroke cost 6 ms instead of 580 and an unrelated
  write 22 ms instead of 620. Last Modified shows Classicy's clock, as the
  date rows compare. The View menu sorts by Name, Size, Kind or Date and
  follows a header click, which drops the selection (8.1); the Label menu
  sets the selected file's label (not for a read-only, system or derived
  item). Results follow the live tree: an item that has gone leaves the
  list, and each row is drawn from the item now at its path. Closing Items
  Found leaves the Find window and ends its size reads; closing the last
  window quits Find File, as 8.1 did; a reload closes an Items Found window
  saved open (its results were the session's).
- **Opening and revealing**: Open Item (**⌥O**, double-click, Return) opens a
  result with `openClassicyFileSystemPath`, the Finder's routing under the
  trust of the dispatch (a document is recorded under Recent Documents
  exactly as a Finder open is; a folder comes to the front in its Finder
  window). Open Enclosing Folder (**⌥E**) uses
  `revealClassicyFileSystemPath(fs, path, dispatch)` →
  `"revealed" | "invisible" | "missing"`: the Finder comes to the front with
  the item selected in its folder's window, or on the desktop for an item in
  the Desktop Folder (`ClassicyAppFinderRevealItem`, §2). A reveal is spent
  once shown: the window sends `ClassicyAppFinderRevealDone { seq }`, and
  closing the folder's window forgets it too, so the folder opened again by
  hand selects nothing. An invisible item,
  or one inside an invisible folder (the Trash included), is refused with
  8.1's alert, "Unable to open enclosing folder for “name” because it is
  invisible (or is inside an invisible folder)."
- **Menus**, on both windows: File (About, Find… ⌥F, Close Window ⌥W, More
  Choices ⌥M, Fewer Choices ⌥R, Open Item ⌥O, Open Enclosing Folder ⌥E,
  Quit ⌥Q: 8.1's ⌘ keys on Option, the browser keeping ⌘), Edit (the
  standard text Edit menu), View, Label. 8.1's Print Item, Get Info,
  Sharing… and Preferences (list font, "full descriptions") are left out:
  Classicy has no printing, Get Info or file sharing, and the list draws in
  the theme's font.

**Search sources** (`registerClassicyFindSource`,
`ClassicyFindSources.ts`) make a host's own content findable, after
Sherlock's Search Internet (Mac OS 8.5: "Words", a list of sites each with an
On box, Search). With one or more registered, Find File gains tabs, Find File
and Search Internet (8.5's names; without any, it is 8.1's window, no tabs).
A host whose content is not on the Internet names them in its own words:

```ts
import { registerClassicyFindSource, dispatch } from '@classicy/classicy'

registerClassicyFindSource({
    id: 'my-archive',              // registering an id again replaces it in place
    name: 'The Archive',           // the channel list and the results' Site column
    icon: archiveIcon,             // optional
    search: async (words, { signal }) => {
        const res = await fetch(`/api/search?q=${encodeURIComponent(words)}`, { signal })
        const hits = await res.json()
        return hits.map((hit) => ({
            name: hit.title,           // required
            kind: 'broadcast',         // required: the Kind column
            icon: hit.thumb,           // optional
            open: () => dispatch({ type: 'ClassicyDesktopOpenUrl', url: hit.url, disposition: 'browser-new' }),
        }))
    },
    timeoutMs: 15_000,             // optional: give up after 15 s (default 30 s)
}, {
    // optional: in place of Sherlock's "Search Internet", "Search Sites", "Site"
    labels: { tab: 'Search Archive', sites: 'Collections', site: 'Collection' },
})
```

- `search(query, { signal })` gets the words typed and returns a promise of
  results; each source switched on is asked at once. `signal` aborts when a
  new search starts (Return in the Words field while one runs; a search on
  the Find File tab too), on Stop, when Find File quits, or when the source
  has not settled within its `timeoutMs` (default
  `CLASSICY_FIND_SOURCE_TIMEOUT_MS`, 30 s: Classicy's bound, Sherlock's own
  was not observed): stop work and settle. Whatever a source answers after
  its signal aborted is ignored; a source given up is logged at `warn`
  (outcome `timedOut`). While the sources search, the Find File tab stays
  usable (each tab dims only for its own search).
- Labels: `registerClassicyFindSource(source, { labels })` names the tab,
  the list of sources and the results' site column (`tab`, `sites`, `site`;
  each a single line of 1 to 64 characters, else ignored with a `warn`);
  the first source registered with labels names them, a label left out
  keeping Sherlock's word; registering a source again replaces its labels
  too (without `labels`, it has none). `getClassicyFindSourceLabels()` /
  `useClassicyFindSourceLabels()` read them; `CLASSICY_FIND_SOURCE_LABELS`
  holds Sherlock's.
- Isolation: a source that throws, rejects or resolves with no array gives
  no results and is logged, `classicyLog("error", "ClassicyFindFile",
  'Search source "<id>" failed', { source, error })`; the others are shown.
  Results without a string `name` and `kind` and an `open` function are
  dropped with a `warn`. An aborted search logs nothing.
- Results list each source's in registration order (its own order kept),
  under Name, Kind and Site, then sorted by the list; the path pane shows
  the site, then the result. Open Item calls `open()` through
  `openClassicyFindSourceResult` (a throw, or a returned promise that
  rejects, is logged at `error`); Open Enclosing Folder is dimmed for them.
- `unregisterClassicyFindSource(id)`, `listClassicyFindSources()`,
  `subscribeClassicyFindSources(listener)` and `useClassicyFindSources()`
  read and follow the registry; `searchClassicyFindSources(query, {
  sourceIds?, signal, onResults? })` runs them as Find File does.
- **Both packages show the channels.** System 7.5 had Find File but no
  Sherlock; System 7 shows them anyway (in its own tab look), so a host's
  content stays findable whichever package is drawn. A host without sources
  sees System 7.5's own Find File, which is 8.1's (observed on 7.5.3).
- Privacy: the words typed (name, text rows, Words) never reach analytics
  (`ClassicyInput`'s `analyticsPrivate`), nor do the location pop-up's
  choices (`ClassicyPopUpMenu`'s `analyticsPrivate`); Find File's window
  titles are fixed. Opening or revealing a result sends the opened window's
  title, as a Finder double-click does (the repo-wide trade-off, CLAUDE.md
  "Analytics").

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
`localHMS` (`"HH:MM:SS"`) advance every second, drift-free. It stops at
`maxDateTime` (`boundaryLocked`), and so does the menu bar's clock, which
stores the bound as it reaches it and never shows a second past it. Actions (all
routed via the `ClassicyManagerDateTime*` prefix):

| Type | Payload | Effect |
|---|---|---|
| `ClassicyManagerDateTimeSet` | `{ dateTime: Date }` (a real `Date` instance) | set the clock; clamped into `[minDateTime, maxDateTime]`, the bounds compared as instants (`Date.parse`), so a bound written `"…T12:00:00Z"` or with an offset (`"…T17:00:00+05:00"`) locks the clock as `"…T12:00:00.000Z"` does; the bound reached is stored in `toISOString()`'s form |
| `ClassicyManagerDateTimeTZSet` | `{ tzOffset: string }` (numeric, −12…14) | set timezone offset; the zone is no city's (`timeZoneCity` null) |
| `ClassicyManagerDateTimeSync` | — | adopt host machine time + offset (honors bounds); with a city chosen, the time only, the city's zone kept (its daylight-saving time read at the new time), as 8.5's network time sets it, and under `syncTimeOnly` the calendar date shown (read in the city's zone) kept too, the city never forgotten; without a city, `daylightSavingInEffect` set to whether the browser's zone is in daylight-saving time, so the offset adopted and the flag agree; records `networkTime.lastSync` |
| `ClassicyManagerDateTimeSetCity` | `{ city: string }` ("City, Country", one of `CLASSICY_TIME_ZONE_CITIES`) | Set Time Zone's OK: the city and its zone (an unknown city is refused with a warning) |
| `ClassicyManagerDateTimeSetDaylightSaving` | `{ automatic?: boolean, inEffect?: boolean }` | "Set Daylight-Saving Time Automatically" (default on: a city's zone rules set `timeZoneOffset` and `daylightSavingInEffect` as the clock runs) and, while it is off, "Daylight-Saving Time is in effect" (the city's standard offset plus its shift; a clock with no city moves an hour) |
| `ClassicyManagerDateTimeSetNetworkTime` | `{ enabled?, server?, update?: "automatic" \| "every" \| "manual", everyHours?: 1…999 }` | "Use a Network Time Server" and Server Options; while enabled, Date & Time syncs as Mac OS 8.5's: when the clock reads a second off the computer's ("automatically"), every N hours after the last sync, or only on Set Time Now (`useClassicyNetworkTime`, checked on mount and each minute; never while `dateTimeLocked`, paused or at a bound) |
| `ClassicyManagerDateTimeSetDateFormat` | `{ dateFormat: Partial<ClassicyDateFormat> }` | Date Formats' OK: the short date's order, separator, leading zeros and century, the long date's prefix, parts, separators and leading zero; each field checked, a bad one kept as it was |
| `ClassicyManagerDateTimeSetTimeFormat` | `{ timeFormat?: Partial<ClassicyTimeFormat>, militaryTime?: boolean }` | Time Formats' OK: 24 hour (`militaryTime`), noon and midnight at 0:00 or 12:00, the leading zero for the hour, the before/after-noon strings and the separator |
| `ClassicyManagerDateTimeSetClockOptions` | `{ displaySeconds?, displayPeriod?, displayDay?, flashSeparators? }` | Clock Options' OK: the menu bar clock's display format (8.5's defaults: no seconds, AM/PM, no day, no flashing) |
| `ClassicyManagerDateTimeShowClock` | `{ show: boolean }` | the panel's Menu Bar Clock On / Off |
| `ClassicyManagerDateTimePause` / `Resume` | — | freeze/unfreeze (`Resume` is a no-op while `boundaryLocked`) |
| `ClassicyManagerDateTimeLock` / `Unlock` | — | lock the control panel UI |

Pure helpers: `toLocalDate(iso, tzOffsetHours)`, `toLocalHMS(iso, tzOffsetHours)`,
`classicyClockOffsetHours(timeZoneOffset)` (the stored offset in hours
east of UTC, fractional zones included: a Sync stores 5.5 in India, 5.75 in
Nepal, -3.5 in Newfoundland; 0 for a value that is not a number; the one
reading of the zone, which the menu bar's clock, the Date & Time control
panel, `useClassicyDateTime`'s `tzOffset` and every date the Finder and
Find File show go through) and `classicyClockDay(iso, tzOffsetHours)`
(`YYYY-MM-DD` on the clock, for a selector that changes only at its
midnight). The control panel shows the clock as it runs (the store's
running clock, `classicyFileSystemNow`), reading the current second when
its window opens and ticking each second while it is open, as Mac OS 8.1's
does; a Sync, a time set or a zone chosen in it shows at once. While a
field of its pickers holds the keyboard the fields stop, as 8.1's do, so
an edit sets the hour, minutes and seconds the user sees, and leaving the
fields lets them run on. An edit keeps every field it does not change as
the panel shows it: a date edit the time shown, a time edit the date
shown, and edits made in one visit each other's, each picker given the
other's edits (never re-seeded itself while it is edited) and bounded on
the whole date and time shown; nothing is read from the store's last
write, which the menu bar's clock makes once a minute and nothing makes
without it. It shows the clock's own wall time, given to its
pickers in their `utc` mode as a Date whose UTC fields are the clock's
(`toLocalDate`), a frame with no zone: the browser's daylight-saving
changes never apply, so a summer date read on a winter day reads its own
hour, and a clock time inside the browser zone's own spring-forward hour
or repeated autumn hour reads as it is. It reads the pickers' UTC fields
back as that wall time and takes it to the instant in milliseconds, so a fractional zone keeps its minutes and setting
the time never moves the clock's date; it stores what it always stored,
`dateTime` (a UTC instant) and the zone string.

**The panel as Mac OS 8.5 draws it** (finder round 3; the 8.5 audit's
captures, `resources/screenshots/mac-os-8.5/date-time/`): Current Date and
Current Time boxes side by side, each with its field and Date Formats… or
Time Formats…; the Time Zone box ("Set Daylight-Saving Time
Automatically", "Daylight-Saving Time is in effect", dimmed while
automatic, "<City> is a city in the current time zone." or "The time zone
has not been specified.", Set Time Zone…); the Use a Network Time Server
box (its checkbox the title; "Time server: …", the last sync, Server
Options…, dimmed until it is checked); the Menu Bar Clock heading with On /
Off (`show`) and Clock Options…; the Help button (Apple Guide's
`date-and-time` topic). There are no Time Format radios, Sync or Quit
button. Each button opens 8.5's movable modal dialog
(`ClassicyDateAndTimeDialogs.internal.tsx`), titled, OK the default and
Cancel on Escape: **Date Formats** (Region U.S., Long Date, Short Date,
Samples) and **Time Formats** (Region, Clock 24 or 12 hour with noon and
midnight, Format, leading zero, Samples) store `dateFormat` and
`timeFormat` (`ClassicyDateTimeFormats.ts`: the U.S. defaults, `classicyDateFormatOf`,
`classicyTimeFormatOf`, `formatClassicyShortDate`, `formatClassicyLongDate`,
`formatClassicyTime`), which the pickers (`order`, `separator`, leading
zeros, `showCentury`, `hourCycle`, `leadingZeroHour`, `periodLabels`) and
the menu bar's clock (its hour, separator and strings, and the short date
a click shows) read; **Set Time Zone** lists the cities
(`CLASSICY_TIME_ZONE_CITIES`, `ClassicyTimeZones.ts`: Mac OS 8.5's and
8.1's captured cities, TN1142's Regina and Tianjin, and a city for each
zone the old pop-up offered, fractional ones included) in City and Country
columns, sortable, sorted by City; a city's rules are its IANA zone's,
read through `Intl` (`classicyZoneOffsetHours`, `classicyCityClockOffset`,
and `classicyCityInstantForWall`, which the panel uses so a date set
across a daylight-saving change keeps the time typed, as Mac OS keeps
local time); **Server Options** (the server, the update rule, Set Time
Now, which is `ClassicyManagerDateTimeSync`); **Clock Options** (Menu Bar
Display Format's four options; the battery level, a custom clock color,
the chimes and the clock's font drawn as 8.5 draws them and dimmed:
Classicy has no battery, chime sounds or clock font of its own).

**Dates on the clock.** Every date the Finder, a `ClassicyFileBrowser` and
Find File show is on Classicy's clock, never in the browser's zone: the
list view's Date Modified and Date Created, its "Today" and "Yesterday"
(the clock's days), and Items Found's Last Modified, all in the zone the
clock reads (`classicyClockOffsetHours`), so a file saved at the clock's
8:30 reads 8:30 everywhere. A date is moved into the clock's frame with
`classicyClockDate(date, offsetHours)` (from `FinderViewOptions.ts`; its UTC
fields read the clock's wall time, `toLocalDate`'s frame) and written with
`formatFinderClockDate(value, now, relative)`, which reads UTC fields;
`formatFinderDate` still reads the browser's zone for hosts that call it.
The list view's `now` is in that frame (Finder passes `toLocalDate` of the
clock); omitted, it is the clock's day. The dates themselves come from the
clock too: a file created (`writeFile`, a file dialog's save) or saved
(SimpleText) while a user-set clock runs is dated on it, Date Created and
Date Modified alike (`ClassicyFileSystemClock.internal.ts`, which the store
points at its running clock as it loads: the stored `dateTime` plus the
real time since it was written, frozen while paused or held at a bound,
`ClassicyRunningClock.internal.ts`, so a host with file dialogs and no
desktop, where no menu bar clock writes the minute, dates files on it too).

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
are executed exactly once by the auto-mounted `ClassicyOpenUrlController`,
in a task of its own after React's commit (Firefox's `window.open` runs the
page's queued tasks before it returns, which inside the commit re-entered
React: "Should not already be working."; found by story 0227-815), still
within the click's user activation.
Note the action is on the guarded `ClassicyDesktop*` floor — it can never be
dispatched untrusted (stack scripts cannot navigate the page), so dispatch it
trusted from your own code. `readShortcutDisposition(value)` normalizes
untrusted disposition strings.

---

## 14. Rules & Gotchas for Agents

1. **Always select** when reading the store: `useAppManager(s => s.System.Manager.Applications.apps[id])`. The app slice is `Applications`, not `App`.
2. **Never mutate app/file-system state directly.** Apps change state only by dispatching actions handled by their registered handler; file system changes only via `fs.writeFile`/`mkDir`/`rmDir`/`setMetadata`.
3. **Module-scope registration, render-time reads**: `registerClassicyIcons` (and the other `registerClassicy*` asset registrars, §5), `registerApp`, `registerClassicyFileSystemAdapter`, `registerClassicyStateAdapter`, and HyperCard registrations must run before first render (top-level of an entry module). Registering is module scope; reading an asset is not: use `useClassicyAsset`/`resolveClassicyAsset`, never a module-scope capture of an icon or art URL.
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
