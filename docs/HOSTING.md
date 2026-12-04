# Hosting Classicy

How to put Classicy in an application: bundlers, styles, strict CSP, server
rendering, tests, first-visit state and the host props. The
[README](https://github.com/robbiebyrd/classicy#readme) has the quick start;
[`AGENT-REFERENCE.md`](AGENT-REFERENCE.md) §1 is the complete reference
(every snippet, every export); [`BUILDING-APPS.md`](BUILDING-APPS.md) is the
guide to writing the apps that run inside the desktop. This file ships with
`@classicy/classicy` at `node_modules/@classicy/classicy/docs/HOSTING.md`.

## Install and register a look

Classicy is a framework, `@classicy/classicy`, and the looks it draws, its
Appearance Packages (`@classicy/appearance-platinum`,
`@classicy/appearance-system7`, `@classicy/appearance-windows98`; see
[Appearance Packages](https://github.com/robbiebyrd/classicy/blob/main/docs/APPEARANCE-PACKAGES.md)).
Install the framework and at least one package, every one at the same
version, and bump them together. A host that auto-bumps dependencies
(Renovate, a script, pnpm's `minimumReleaseAgeExclude`) lists every Classicy
package it loads.

```sh
pnpm add @classicy/classicy @classicy/appearance-platinum react react-dom
```

Import each package once at your app's entry, before you render. The
framework registers no look of its own: without a package, `ClassicyDesktop`
draws a "No Appearance Package is loaded" message (showing the import line)
instead of the desktop, mounts none of its children and logs one error per
page; the desktop appears as soon as a package registers.

```tsx
import "@classicy/appearance-platinum";
import { Classicy } from "@classicy/classicy";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root")!).render(
  <Classicy>{/* your ClassicyApp components */}</Classicy>,
);
```

`Classicy` is `ClassicyAppManagerProvider` with `ClassicyDesktop` inside it,
in one tag, and takes both components' props. Both stay exported: nest them
yourself only when something must sit between them, and then import
`ClassicyDesktop` **eagerly**. Mounted lazily, a tick after the provider, it
corrupts the manager's state: early dispatches reach a reducer whose state
the desktop has not seeded yet, and every dispatch after that throws.

```text
Classicy
└── ClassicyAppManagerProvider     (analytics, sound, the store)
    └── ClassicyDesktop            (menu bar, desktop icons, Control Strip or taskbar)
        └── your apps: ClassicyApp → ClassicyWindow → controls
```

## Bundlers

Importing `@classicy/classicy` injects its stylesheet. Each Appearance
Package's fonts, art, wallpapers and sound sprites are files in its
`dist/assets/`, referenced with `new URL("assets/…", import.meta.url)`.

**Vite.** Vite's dev server pre-bundles dependencies into
`node_modules/.vite/deps/`, which breaks those file URLs (they return the
SPA fallback page). Exclude every Classicy package you load from the
pre-bundle, as `example/vite.config.ts` does:

```ts
// vite.config.ts
export default defineConfig({
  optimizeDeps: {
    exclude: [
      "@classicy/classicy",
      "@classicy/appearance-platinum",
      "@classicy/appearance-system7", // when you load it
      "@classicy/appearance-windows98", // when you load it
    ],
  },
});
```

Any CommonJS dependency they pull in may then need to go in
`optimizeDeps.include`. A Vite production build needs nothing more.

**webpack 5, Rollup with a URL plugin, Next.js.** Bundlers that handle
`new URL(…, import.meta.url)` copy and serve each file the code references;
they need no setting.

**Plain esbuild, Rollup without such a plugin, anything else.** Copy each
loaded package's `dist/assets/` next to your bundle, and
`@classicy/classicy`'s `dist/sample.mp4` (the Movie Player's sample movie)
too. The PDF viewer's worker needs nothing: it is embedded in the core's
bundles.

### Which file a bundler or runtime loads

- A browser app, through any bundler: `import`.
- A Node server: `import`, or `require()`, which reaches
  `dist/classicy.umd.cjs`, the UMD bundle under its CommonJS name (`main`
  names it too). `require()` needs Node 20.19, 22.12 or later, the first
  whose own `require()` loads an ES module without a flag (the core requires
  `react-player`, which ships ES modules only); on an older Node the bundle
  throws an error that names them. `require()` is for Node only: a browser
  bundle that `require()`s a Classicy package fails at its build (esbuild and
  webpack both report the package's `require` entry as disabled), so
  `import` there.
- A `<script>` tag (unpkg, jsDelivr): `dist/classicy.umd.js`, the same
  bundle byte for byte under its script name, which the `unpkg` and
  `jsdelivr` fields name, so a bare CDN URL serves it. Never the `.cjs` name:
  jsDelivr serves it as `application/node`, which a browser refuses to run.
- Each Appearance Package ships the same pair,
  `dist/appearance-<id>.umd.cjs` and `dist/appearance-<id>.umd.js`.
- Load the core and its packages the same way in one process: a process
  that both `import`s and `require()`s Classicy gets two separate libraries,
  each with its own registries. TypeScript hosts in CommonJS type-check
  `require()` too: the packages ship `.d.cts` declarations for it.

## Styles: cascade layers and Tailwind

Classicy's stylesheet is in cascade layers
(`@layer classicy.base, classicy.package, classicy.user`), declared first in
`<head>`. So **unlayered host CSS and every host layer beat Classicy whatever
the specificity**: a host `button { … }` or Tailwind v4's Preflight restyles
Classicy's controls.

- To override Classicy on purpose, write unlayered rules or put them in
  `@layer classicy.user { … }`.
- To keep a broad default (a reset) from overriding Classicy's components,
  put it in the reserved sublayer `classicy.base.host`, which Classicy never
  declares.
- Classicy's state classes are bare generic names (`active`, `open`,
  `error`, `selected`, `hover`, …), so a host's global `.active { … }`
  matches Classicy elements too: scope such rules to your own markup.

**Tailwind v4.** `@import "tailwindcss";` loads Preflight into `@layer base`,
which outranks Classicy, and a second Preflight import beside it does not
help. **Replace** the shorthand with its granular form, moving only
Preflight:

```css
/* replaces @import "tailwindcss"; */
@layer theme, base, components, utilities;
@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/preflight.css" layer(classicy.base.host);
@import "tailwindcss/utilities.css" layer(utilities);
```

Tailwind's utilities still beat Classicy, which is usually what you want from
a `class="…"` on a Classicy element. AGENT-REFERENCE §1, "Cascade layers
(overriding Classicy styles)", has the whole contract.

### Components outside a desktop

A component rendered outside `ClassicyDesktop` gets structure only, no look.
Wrap it in an element carrying `class="classicyDesktop"`, the package's
`data-classicy-appearance` and the theme and asset variables, with
`id="classicyDesktop"` so portals (menus, balloons) render inside it rather
than falling back, unstyled, to `document.body`:

```tsx
<div
  id="classicyDesktop"
  className="classicyDesktop"
  data-classicy-appearance="platinum"
  style={{ ...getThemeVars(getTheme("default")), ...useClassicyAssetVars() }}
>
  <ClassicyButton>OK</ClassicyButton>
</div>
```

(`useClassicyAssetVars` is a hook: call it in the wrapping component.)

## Strict Content Security Policy

A policy that blocks inline `<style>` blocks the stylesheets Classicy and
each package inject at runtime. Link the files instead, first in `<head>` and
in this order: the core's structure, then each package's look and its fonts.

```html
<link rel="stylesheet" href="/node_modules/@classicy/classicy/dist/classicy.css">
<link rel="stylesheet" href="/node_modules/@classicy/appearance-platinum/dist/classicy-platinum.css">
<link rel="stylesheet" href="/node_modules/@classicy/appearance-platinum/dist/classicy-platinum.fonts.css">
```

As package `exports` they are `@classicy/classicy/dist/classicy.css`,
`@classicy/appearance-platinum/classicy-platinum.css` and
`@classicy/appearance-platinum/classicy-platinum.fonts.css`; System 7 and
Windows 98 ship `classicy-system7.css`/`classicy-system7.fonts.css` and
`classicy-windows98.css`/`classicy-windows98.fonts.css` the same way (each
package's README has its list).

- The fonts file holds the same `@font-face` rules the package writes, each
  pointing at its `.woff2` in the package's `dist/assets/`: serve that folder
  beside it and allow it in `font-src`.
- Allow `data:` in `img-src` (`img-src 'self' data:`): a dimmed icon (a
  hidden application's in the Application menu, a disabled list row's) is
  drawn on a canvas and shown from a `data:` URL, and a few masks and glyphs
  are inline `data:` images.
- Link the files rather than importing them through your bundler: Vite
  inlines the small Monaco font as a `data:` URL, which `font-src 'self'`
  blocks. If you must import them, set `build.assetsInlineLimit: 0` or allow
  `font-src data:`.

## Server rendering (Next.js, Remix, Astro)

The bundles load in Node with no DOM (checked on Node 20.18 through 26), so a
server-rendering host imports Classicy as it is, without
`dynamic(() => import(…), { ssr: false })` or a client-only island.

On the server the desktop renders an empty shell, `<div
class="classicyDesktop">` with your `className` and `style`; hydration
renders the same shell, so nothing mismatches, and the desktop draws right
after it. Everything it shows waits for the client: the state saved in
`localStorage`, the viewport, the theme, the asset URLs, sound and the
startup screen. Lone components (a button, a pop-up menu on your own page)
render in full. A server render reads no browser storage, starts no timer,
raises no warning and logs nothing. A `createRoot` host draws the desktop on
its first render. The stylesheet arrives with the JS; to have it in the
server's HTML, link the stylesheets as a strict-CSP host does (above).

### Next.js (App Router)

`@classicy/classicy` starts with `"use client";`, so a server component
(`app/page.tsx`, a layout) imports Classicy's components and renders them
directly, with no client wrapper of your own. Pass them serializable props
(strings, numbers, plain objects, JSX children); function props (`onClick`)
and calls of Classicy's functions (`registerApp`, `registerClassicyIcons`)
belong in a client module. Route handlers and server actions run on the
server with no client module to move a call into, so they cannot call
Classicy's functions at all: there every Classicy export is a client
reference, which React refuses to call on the server.

An Appearance Package registers itself when it runs, which must happen in
the browser, so import it from a client module: the client component that
renders the desktop, or a client component of one import that your root
layout renders. Imported from a server component, it fails `next build`.

```tsx
// app/classicy-packages.tsx
"use client";
import "@classicy/appearance-platinum";

export function ClassicyPackages() {
  return null;
}

// app/layout.tsx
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

// app/page.tsx
import { Classicy } from "@classicy/classicy";

export default function Page() {
  return <Classicy style={{ height: "100vh" }}>{/* your apps */}</Classicy>;
}
```

The packages' fonts, art and sound files need no setting: Next.js's bundler
(Turbopack, or webpack with `next build --webpack`) copies each one its code
references and serves it under `/_next/static/media/`. Checked with Next.js
16.4.6 on both bundlers, with `next build`, `next start` and `next dev`.

The Pages Router needs none of this: import the packages in a page as in any
React app, and `getServerSideProps` may call Classicy's functions. Hosts
without React Server Components (Vite, Remix, React Router, Astro) are
unaffected by the directive; Rollup used on its own prints one harmless
`MODULE_LEVEL_DIRECTIVE` warning for it, which an `onwarn` filter silences.

## Jest

Jest works through `require()` in its node and jsdom environments with
settings of your own: transform `react-player` (ES modules only), and give
jsdom `structuredClone`, `TextEncoder` and `TextDecoder`. Jest 29's jsdom
environment also needs
`testEnvironmentOptions: { customExportConditions: ["node", "node-addons"] }`,
since it resolves under `browser`, for which the packages' `require` entry is
disabled, or, narrower, a `moduleNameMapper` that points each Classicy
package at `require.resolve(name)`, its `.umd.cjs` bundle; Jest 30 resolves
under `node` already. AGENT-REFERENCE §1 has the snippets, and more on stack
traces and source maps.

## First-visit state

Classicy saves the desktop in `localStorage` (`classicyDesktopState`) and the
file system under `classicyStorage`. What a host seeds applies **on first
load only**, when nothing is saved; returning visitors keep what they have.

### `defaultState`

A deep-partial `ClassicyStore` merged over the built-in defaults:

```tsx
<Classicy
  defaultState={{
    System: { Manager: { DateAndTime: {
      dateTime: "2001-09-11T12:40:00.000Z", // 8:40 AM US Eastern (EDT, UTC-4)
      timeZoneOffset: "-4",
    } } },
  }}
>
  {/* ... */}
</Classicy>
```

Arrays in `defaultState` replace their default counterparts wholesale (they
are not concatenated). Seed a look other than Platinum with
`System.Manager.Appearance.packageId`, and turn Recent Items off with
`System.Manager.Desktop.recentItems: { enabled: false }`. To force a value
on every load regardless of saved state, dispatch the change at runtime (or
clear `localStorage["classicyDesktopState"]`, which resets the desktop).

### `defaultFileSystem`

`defaultFileSystem` and `defaultFileSystemMode` seed the virtual file system
that the Finder and the other file-aware apps use:

```tsx
<Classicy
  defaultFileSystem={{
    "Macintosh HD": {
      _type: "drive",
      Documents: {
        _type: "directory",
        "My Document.txt": {
          _type: "text_file",
          _mimeType: "text/plain",
          _data: "Hello, Classicy!",
        },
      },
    },
  }}
  defaultFileSystemMode="merge"
>
  {/* ... */}
</Classicy>
```

- `"merge"` (default) deep-merges your tree onto the library's
  `DefaultFSContent`; `"exclusive"` uses your tree as the whole file system.
- The startup disk is stored under `"Macintosh HD"` and every path keeps that
  key. What it is called is resolved when drawn: the user's name for it,
  else the key when your seed names it otherwise, else the active package's
  default ("Macintosh HD" under Platinum and System 7, "(C:)" under
  Windows 98). AGENT-REFERENCE §8, "The startup disk's name".
- To correct a **returning** visitor's saved tree (renaming a seeded file,
  fixing a bad URL), pass `defaultFileSystemSeedMigrations`, one-time
  corrections applied against stored state (AGENT-REFERENCE §1).
- `fileSystemStorageKey` moves the file system to another `localStorage`
  key.

BUILDING-APPS §11 and §17 cover files and persistence from an app's side.

## The built-in apps

`ClassicyDesktop` mounts the Finder and these apps itself; do not mount them
again. Each can be turned off with a prop on `Classicy` (or
`ClassicyAppManagerProvider`):

```tsx
<Classicy
  disableSimpleText={false}    // default: false (loads)
  disablePDFViewer={false}     // default: false (loads)
  disableMoviePlayer={true}    // opt out of Movie Player
  disablePictureViewer={true}  // opt out of Picture Viewer
  disableHyperCard={true}      // opt out of HyperCard
  disableWebViewer={true}      // opt out of Web Viewer
  disableCalculator={true}     // opt out of Calculator
/>
```

A disabled app is also cleared from what a visitor saved before you disabled
it: its Apple-menu entry, its Applications listing and an open window go away
on their next visit. Disabling only stops the app from auto-mounting: it
remains available to import and render yourself (for example
`import { PDFViewer } from "@classicy/classicy"`), and an app you render
yourself keeps its entries.

The rest are always mounted and cannot be turned off: the Finder, Find File,
Apple Guide, the Application Switcher and the control panels (Appearance,
Sound, Date & Time, Drive Setup, Screen Saver, Control Strip, Apple Menu
Options and Mac OS Easy Open). AGENT-REFERENCE §4.10 has the table.

## Host props worth knowing

Every prop is optional. AGENT-REFERENCE §1 ("Classicy" and
"ClassicyAppManagerProvider props") and §4.7 (`ClassicyDesktop`) have the full
tables.

| Prop | Default | What it does |
|---|---|---|
| `defaultState`, `defaultFileSystem`, `defaultFileSystemMode`, `defaultFileSystemSeedMigrations` | — | First-visit state (above) |
| `fileSystemStorageKey` | `"classicyStorage"` | The `localStorage` key of the desktop's file system |
| `disable<App>` | `false` | Turn off a built-in app (above) |
| `defaultMuted` | `false` | Boot with sound off (first mount only; not saved) |
| `clockPersistence` | `"offset"` | How the virtual clock is saved: `"offset"`, its lead over the host's clock, so it runs on while the page is closed; `"absolute"`, the moment it showed, so a reload resumes there (a clock that is a playback position). It changes the saved shape: `clockOffsetMs` in place of `dateTime` (AGENT-REFERENCE §12) |
| `sessionLock` | `true` | One tab at a time uses the desktop; another tab offers **Use Here**. `false` lets every tab write, the last write winning |
| `windowDragFeedback` | the package's | `"outline"` (Platinum's and System 7's: an outline follows the pointer, the window moves at the release) or `"live"` (the window follows the pointer), for every package |
| `themeLinks` | `false` | Open theme links made by the Appearance Manager's Copy Theme Link, after asking (AGENT-REFERENCE §8, "Theme links") |
| `controlStrip` | — | The Control Strip's props (`disabledModules`, `defaultCollapsed`, `defaultWidth`), or `false` to hide it |
| `startupScreen`, `startupDuration`, `startupLogo`, `startupWordmark`, `bootScreen`, `preBootScreen` | `true`, `4000` | The startup screen and its parade, or your own boot screen |
| `userName`, `onLogOff` | — | Windows 98's shell only: the Start menu's Log Off <name>... and what it runs |
| `gaMeasurementIds`, `gtmContainerId`, `appName`, `eventPrefix` | — | Analytics (BUILDING-APPS §15) |
| `className`, `style` | — | Reach the desktop's root, `#classicyDesktop` |

## Mirroring to a backend

Classicy is browser-local. To keep a signed-in user's desktop and files on
your server:

- `registerClassicyStateAdapter` mirrors the desktop state (themes, windows,
  icons, settings), with `flushClassicyState` and `reconcileClassicyState`
  (AGENT-REFERENCE §7, "Mirroring the desktop state"). Its snapshots carry
  the clock as `clockPersistence` saves it and the icon grid the desktop
  icons were laid out in (`Desktop.iconGrid`).
- `registerClassicyFileSystemAdapter` mirrors the file system, as a journal
  of changes or as debounced snapshots, with a two-way boot reconcile
  (AGENT-REFERENCE §7, "Mirroring to a backend").

## Browser support

Chrome/Edge 120+, Safari 16.2+, Firefox 113+. Theme colors are mixed in CSS
with `color-mix()` (Safari 16.2, Firefox 113), and icons are drawn with
unprefixed `mask-image` and mask compositing (Chrome 120); in an older
browser those declarations are dropped, so tints, overlays and icon art go
missing.
