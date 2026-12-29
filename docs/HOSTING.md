# Hosting Classicy

A host is the web application that Classicy runs inside: the page, its
build and its server. This guide is for the person setting that up. It
covers how to put Classicy in an application: bundlers, styles, strict CSP,
server rendering, tests, first-visit state and the host props.

Each section starts with what you need to do and why. Three other
documents sit beside it:

- The [README](https://github.com/robbiebyrd/classicy#readme) has the quick
  start.
- [`BUILDING-APPS.md`](BUILDING-APPS.md) is the guide to writing the apps
  that run inside the desktop.
- [`AGENT-REFERENCE.md`](AGENT-REFERENCE.md) is the complete reference. Its
  [installation part](reference/01-installation-and-setup.md) has every snippet and
  every export for a host.

This file ships with `@classicy/classicy` at
`node_modules/@classicy/classicy/docs/HOSTING.md`.

## Install and register a look

Classicy comes in two parts. The framework, `@classicy/classicy`, holds the
desktop, the windows and the apps. The looks it draws are separate
packages, its Appearance Packages: `@classicy/appearance-platinum`,
`@classicy/appearance-system7` and `@classicy/appearance-windows98`.
[Appearance Packages](https://github.com/robbiebyrd/classicy/blob/main/docs/APPEARANCE-PACKAGES.md)
compares them.

Install the framework and at least one package, every one at the same
version, and bump them together. A host that auto-bumps dependencies
(Renovate, a script, pnpm's `minimumReleaseAgeExclude`) lists every Classicy
package it loads.

```sh
pnpm add @classicy/classicy @classicy/appearance-platinum react react-dom
```

Import each package once at your app's entry, before you render. Importing
a package is what registers its look.

The framework registers no look of its own. Without a package,
`ClassicyDesktop` draws a "No Appearance Package is loaded" message, which
shows the import line, instead of the desktop. It mounts none of its
children and logs one error per page. The desktop appears as soon as a
package registers.

```tsx
import "@classicy/appearance-platinum";
import { Classicy } from "@classicy/classicy";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root")!).render(
  <Classicy>{/* your ClassicyApp components */}</Classicy>,
);
```

`Classicy` is the one tag most hosts need. It is
`ClassicyAppManagerProvider` with `ClassicyDesktop` inside it, in one tag,
and takes both components' props.

Both stay exported. Nest them yourself only when something must sit between
them, and then import `ClassicyDesktop` **eagerly**. Mounted lazily, a tick
after the provider, it corrupts the manager's state: early dispatches reach
a reducer whose state the desktop has not seeded yet, and every dispatch
after that throws.

The tree, from the outside in:

```text
Classicy
└── ClassicyAppManagerProvider     (analytics, sound, the store)
    └── ClassicyDesktop            (menu bar, desktop icons, Control Strip or taskbar)
        └── your apps: ClassicyApp → ClassicyWindow → controls
```

## Bundlers

A bundler has two things to get right: Classicy's styles and its asset
files. The styles need nothing from you, because importing
`@classicy/classicy` injects its stylesheet. The assets are the part to
check. Each Appearance Package's fonts, art, wallpapers and sound sprites
are files in its `dist/assets/`, referenced with
`new URL("assets/…", import.meta.url)`, and your bundler has to serve them.
What that takes depends on the bundler.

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

Each package ships an ES build and a UMD bundle. Which one you get depends
on how you load it:

- A browser app, through any bundler: `import`.
- A Node server: `import`, or `require()`, which reaches
  `dist/classicy.umd.cjs`, the UMD bundle under its CommonJS name (`main`
  names it too).
  - `require()` needs Node 20.19, 22.12 or later. Those are the first whose
    own `require()` loads an ES module without a flag, and the core requires
    `react-player`, which ships ES modules only. On an older Node the bundle
    throws an error that names them.
  - `require()` is for Node only. A browser bundle that `require()`s a
    Classicy package fails at its build (esbuild and webpack both report the
    package's `require` entry as disabled), so `import` there.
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

This section matters when your page has CSS of its own, a reset or
Tailwind especially, because that CSS can restyle Classicy's controls
without your meaning it to.

Classicy's stylesheet is in cascade layers
(`@layer classicy.base, classicy.package, classicy.user`), declared first in
`<head>`. So **unlayered host CSS and every host layer beat Classicy whatever
the specificity**: a host `button { … }` or Tailwind v4's Preflight restyles
Classicy's controls. Three rules follow:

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
a `class="…"` on a Classicy element.
[AGENT-REFERENCE §1, "Cascade layers (overriding Classicy styles)"](reference/01-installation-and-setup.md#cascade-layers-overriding-classicy-styles)
has the whole contract.

### Components outside a desktop

You can use one Classicy control on a page of your own, with no desktop
around it: a button in a form, say. A component rendered outside
`ClassicyDesktop` gets structure only, no look, so you give it the look
yourself. Wrap it in an element carrying:

- `class="classicyDesktop"`;
- the package's `data-classicy-appearance`;
- the theme and asset variables;
- `id="classicyDesktop"`, so portals (menus, balloons) render inside it
  rather than falling back, unstyled, to `document.body`.

For example:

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

Read this section if your site sends a Content Security Policy that forbids
inline styles. A policy that blocks inline `<style>` blocks the stylesheets
Classicy and each package inject at runtime. Link the files instead, first in
`<head>` and in this order: the core's structure, then each package's look
and its fonts.

```html
<link rel="stylesheet" href="/node_modules/@classicy/classicy/dist/classicy.css">
<link rel="stylesheet" href="/node_modules/@classicy/appearance-platinum/dist/classicy-platinum.css">
<link rel="stylesheet" href="/node_modules/@classicy/appearance-platinum/dist/classicy-platinum.fonts.css">
```

As package `exports` they are `@classicy/classicy/dist/classicy.css`,
`@classicy/appearance-platinum/classicy-platinum.css` and
`@classicy/appearance-platinum/classicy-platinum.fonts.css`. System 7 and
Windows 98 ship `classicy-system7.css`/`classicy-system7.fonts.css` and
`classicy-windows98.css`/`classicy-windows98.fonts.css` the same way. Each
package's README has its list.

Four more things to know under a strict policy:

- The fonts file holds the same `@font-face` rules the package writes, each
  pointing at its `.woff2` in the package's `dist/assets/`: serve that folder
  beside it and allow it in `font-src`.
- Allow `data:` in `img-src` (`img-src 'self' data:`): a dimmed icon (a
  hidden application's in the Application menu, a disabled list row's) is
  drawn on a canvas and shown from a `data:` URL, and a few masks and glyphs
  are inline `data:` images.
- A package
  [converted from a Kaleidoscope scheme](https://github.com/robbiebyrd/classicy/blob/main/packages/kaleidoscope-converter/README.md#content-security-policy)
  keeps all its pictures in `data:` URLs, so it needs `data:` in `img-src`
  too. It has no stylesheet file to link: the policy must allow its inline
  `<style>`.
- Link the files rather than importing them through your bundler: Vite
  inlines the small Monaco font as a `data:` URL, which `font-src 'self'`
  blocks. If you must import them, set `build.assetsInlineLimit: 0` or allow
  `font-src data:`.

## Server rendering (Next.js, Remix, Astro)

A framework that renders pages on the server can import Classicy like any
other component library. The bundles load in Node with no DOM (checked on
Node 20.18 through 26), so a server-rendering host imports Classicy as it
is, without `dynamic(() => import(…), { ssr: false })` or a client-only
island.

What the server sends is a placeholder, and the browser fills it in:

- On the server the desktop renders an empty shell, `<div
  class="classicyDesktop">` with your `className` and `style`. Hydration
  renders the same shell, so nothing mismatches, and the desktop draws
  right after it.
- Everything the desktop shows waits for the client: the state saved in
  `localStorage`, the viewport, the theme, the asset URLs, sound and the
  startup screen.
- Lone components (a button, a pop-up menu on your own page) render in
  full.
- A server render reads no browser storage, starts no timer, raises no
  warning and logs nothing.
- A `createRoot` host draws the desktop on its first render.
- The stylesheet arrives with the JS. To have it in the server's HTML,
  link the stylesheets as a strict-CSP host does (above).

### Next.js (App Router)

The App Router splits code into server and client components, and Classicy
is all client code. `@classicy/classicy` starts with `"use client";`, so a
server component (`app/page.tsx`, a layout) imports Classicy's components
and renders them directly, with no client wrapper of your own. Two limits
follow from that:

- Pass them serializable props (strings, numbers, plain objects, JSX
  children). Function props (`onClick`) and calls of Classicy's functions
  (`registerApp`, `registerClassicyIcons`) belong in a client module.
- Route handlers and server actions run on the server with no client module
  to move a call into, so they cannot call Classicy's functions at all.
  There every Classicy export is a client reference, which React refuses to
  call on the server.

An Appearance Package registers itself when it runs, which must happen in
the browser, so import it from a client module: the client component that
renders the desktop, or a client component of one import that your root
layout renders. Imported from a server component, it fails `next build`.
The three files below show the second way:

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

If your host's tests run in Jest, they can render Classicy. Jest works
through `require()` in its node and jsdom environments with settings of your
own:

- Transform `react-player`, which ships ES modules only.
- Give jsdom `structuredClone`, `TextEncoder` and `TextDecoder`.
- On Jest 29, the jsdom environment also needs
  `testEnvironmentOptions: { customExportConditions: ["node", "node-addons"] }`.
  It resolves under `browser`, for which the packages' `require` entry is
  disabled. A narrower fix is a `moduleNameMapper` that points each Classicy
  package at `require.resolve(name)`, its `.umd.cjs` bundle.
- Jest 30 resolves under `node` already.

The [installation reference](reference/01-installation-and-setup.md) has the
snippets, and more on stack traces and source maps.

## First-visit state

A host decides what a first-time visitor finds: which look, what the clock
says, which files are on the disk. This is called seeding.

Classicy saves the desktop in `localStorage` (`classicyDesktopState`) and the
file system under `classicyStorage`. What a host seeds applies **on first
load only**, when nothing is saved; returning visitors keep what they have.

### `defaultState`

`defaultState` seeds the desktop's settings. It is a deep-partial
`ClassicyStore` merged over the built-in defaults, so you write only the
values you want to change. This one sets the desktop's clock:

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

Things to know:

- Arrays in `defaultState` replace their default counterparts wholesale
  (they are not concatenated).
- A first visit draws Platinum when it is registered. Seed a look other
  than Platinum with `System.Manager.Appearance.packageId`.
- Turn Recent Items off with
  `System.Manager.Desktop.recentItems: { enabled: false }`.
- To force a value on every load regardless of saved state, dispatch the
  change at runtime. Clearing `localStorage["classicyDesktopState"]` resets
  the desktop.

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
  key, in every package. What it is called on screen is resolved when
  drawn: the user's name for it, else the key when your seed names it
  otherwise, else the active package's default. That default is "Macintosh
  HD" under Platinum and System 7 and "(C:)" under Windows 98. See
  [AGENT-REFERENCE §8, "The startup disk's name"](reference/08-02-appearance-packages.md#the-startup-disks-name).
- To correct a **returning** visitor's saved tree (renaming a seeded file,
  fixing a bad URL), pass `defaultFileSystemSeedMigrations`, one-time
  corrections applied against stored state. The
  [installation reference](reference/01-installation-and-setup.md) describes
  them.
- `fileSystemStorageKey` moves the file system to another `localStorage`
  key.

[BUILDING-APPS](BUILDING-APPS.md) covers files and persistence from an
app's side, in its sections on [files](BUILDING-APPS.md#11-files) and
[persistence](BUILDING-APPS.md#19-persistence).

## The built-in apps

Classicy comes with apps of its own, such as a text editor and a PDF
viewer, and they are on the desktop without your doing anything.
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
it. Its system-menu entry, its Applications listing and an open window go
away on their next visit.

Disabling only stops the app from auto-mounting. It remains available to
import and render yourself (for example
`import { PDFViewer } from "@classicy/classicy"`), and an app you render
yourself keeps its entries.

The rest are always mounted and cannot be turned off: the Finder, Find File,
Apple Guide, the Application Switcher and the control panels (Appearance,
Sound, Date & Time, Drive Setup, Screen Saver, Control Strip, Apple Menu
Options and Mac OS Easy Open). Those are Classicy's own names for them; an
Appearance Package may show an app under another name, as Windows 98 shows
the Finder as Windows Explorer. The
[built-in apps reference](reference/04-10-built-in-apps.md) has the table.

## Host props worth knowing

These are the props on `Classicy` that a host is most likely to set. Every
prop is optional, and a dash means there is no default. The full tables are
in the reference: [`Classicy`'s props](reference/01-installation-and-setup.md#classicy-the-one-root-tag),
[`ClassicyAppManagerProvider`'s props](reference/01-installation-and-setup.md#classicyappmanagerprovider-props-root-provider)
and, for `ClassicyDesktop`, the
[desktop and shell reference](reference/04-07-desktop-and-shell.md).

| Prop | Default | What it does |
|---|---|---|
| `defaultState`, `defaultFileSystem`, `defaultFileSystemMode`, `defaultFileSystemSeedMigrations` | — | First-visit state (above) |
| `fileSystemStorageKey` | `"classicyStorage"` | The `localStorage` key of the desktop's file system |
| `disable<App>` | `false` | Turn off a built-in app (above) |
| `defaultMuted` | `false` | Boot with sound off (first mount only; not saved) |
| `clockPersistence` | `"offset"` | How the virtual clock is saved: `"offset"` or `"absolute"`. See the note below |
| `sessionLock` | `true` | One tab at a time uses the desktop; another tab offers **Use Here**. `false` lets every tab write, the last write winning |
| `windowDragFeedback` | the package's | `"outline"` (Platinum's and System 7's: an outline follows the pointer, the window moves at the release) or `"live"` (the window follows the pointer), for every package |
| `themeLinks` | `false` | Open theme links made by the Appearance Manager's Copy Theme Link, after asking ([theme links reference](reference/08-05-theme-links.md)) |
| `controlStrip` | — | The Control Strip's props (`disabledModules`, `defaultCollapsed`, `defaultWidth`), or `false` to hide it |
| `startupScreen`, `startupDuration`, `startupLogo`, `startupWordmark`, `bootScreen`, `preBootScreen` | `true`, `4000` | The startup screen and its parade, or your own boot screen |
| `userName`, `onLogOff` | — | Windows 98's shell only: the Start menu's Log Off <name>... and what it runs |
| `gaMeasurementIds`, `gtmContainerId`, `appName`, `eventPrefix` | — | Analytics ([BUILDING-APPS, Analytics](BUILDING-APPS.md#15-analytics)) |
| `className`, `style` | — | Reach the desktop's root, `#classicyDesktop` |

**`clockPersistence`.** The desktop has a clock of its own, which a host can
set to any moment. This prop says how that clock is saved:

- `"offset"` saves its lead over the host's clock, so it runs on while the
  page is closed.
- `"absolute"` saves the moment it showed, so a reload resumes there. Use
  it for a clock that is a playback position.

It changes the saved shape: `clockOffsetMs` in place of `dateTime`. The
[date and time reference](reference/12-date-and-time.md) has the details.

## Mirroring to a backend

Classicy is browser-local: everything a visitor does is saved in their own
browser and nowhere else. To keep a signed-in user's desktop and files on
your server, so they follow that person to another device, register an
adapter for each. Classicy calls your adapter as things change, and asks it
for the saved copy at startup.

- `registerClassicyStateAdapter` mirrors the desktop state (themes, windows,
  icons, settings), with `flushClassicyState` and `reconcileClassicyState`
  ([AGENT-REFERENCE §7, "Mirroring the desktop state"](reference/07-file-system-and-sync-adapters.md#mirroring-the-desktop-state)).
  Its snapshots carry the clock as `clockPersistence` saves it and the icon
  grid the desktop icons were laid out in (`Desktop.iconGrid`).
- `registerClassicyFileSystemAdapter` mirrors the file system, as a journal
  of changes or as debounced snapshots, with a two-way boot reconcile
  ([AGENT-REFERENCE §7, "Mirroring to a backend"](reference/07-file-system-and-sync-adapters.md#mirroring-to-a-backend)).

## Browser support

Classicy needs Chrome/Edge 120+, Safari 16.2+ or Firefox 113+. Two CSS
features set those floors:

- Theme colors are mixed in CSS with `color-mix()` (Safari 16.2, Firefox
  113).
- Icons are drawn with unprefixed `mask-image` and mask compositing
  (Chrome 120).

In an older browser those declarations are dropped, so tints, overlays and
icon art go missing.
