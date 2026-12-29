<div align="center">

![Classicy](https://classicy.ing/logo.svg)

##### Previously Platinum
</div>

Classicy draws the classic desktops in React: Mac OS 8 (Platinum), System 7
and Windows 98, each an Appearance Package over one framework. You write
apps as React components (`ClassicyApp`, `ClassicyWindow` and the controls).
Classicy gives them the desktop, menus, the Finder, windows, dialogs,
balloon help, sound, a virtual file system and saved state.

It ships the Finder, SimpleText, Find File, a PDF viewer, QuickTime movie and
picture viewers, HyperCard, a web viewer, a calculator, Apple Guide and the
control panels, all of which run under every look. The
[Storybook](https://demo.classicy.ing/storybook/) shows every component.

- [Website](https://classicy.ing)
- [Demo](https://robbiebyrd.github.io/classicy/)
- [Storybook](https://demo.classicy.ing/storybook/)

## Packages

Every package is released at one version: install the ones you use together,
and upgrade them together.

| Package | What it is |
|---|---|
| [`@classicy/classicy`](https://www.npmjs.com/package/@classicy/classicy) | The framework: the desktop, the apps, the components. It registers no look of its own |
| [`@classicy/appearance-platinum`](packages/appearance/platinum/README.md) | Mac OS 8's Platinum look |
| [`@classicy/appearance-system7`](packages/appearance/system7/README.md) | System 7.5, in black and white and in color |
| [`@classicy/appearance-windows98`](packages/appearance/windows98/README.md) | Windows 95 and 98, with the Windows shell |
| [`create-classicy`](packages/create-classicy/README.md) | `npm create classicy`: a new app, ready to run |
| [`@classicy/kaleidoscope-converter`](packages/kaleidoscope-converter/README.md) | A command that turns a Kaleidoscope scheme file into an Appearance Package |

[Appearance Packages](docs/APPEARANCE-PACKAGES.md) compares the three looks
and how to load several.

## Quick start

The quickest way to see Classicy is to have `create-classicy` make a new
app for you. These four commands create it, install it and start it:

```sh
npm create classicy@latest my-app
cd my-app
npm install
npm run dev
```

It makes a Vite + React + TypeScript app with a starter application and asks
which looks to install. It needs Node.js `^20.19.0 || >=22.12.0`.

You can answer its questions ahead of time with options. With npm, pass
options after `--`
(`npm create classicy@latest my-app -- --appearance windows98,platinum`).
`pnpm create classicy my-app`, `yarn create classicy my-app` and
`bun create classicy my-app` take them as they are. Every option is in
[create-classicy's README](packages/create-classicy/README.md).

## Add to an existing Vite app

If you already have a Vite app, adding Classicy takes three steps. First,
install the framework and a look, at the same version:

```sh
pnpm add @classicy/classicy @classicy/appearance-platinum
```

Second, import the look once, at your app's entry, before you render:

```tsx
import "@classicy/appearance-platinum";
import { Classicy } from "@classicy/classicy";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root")!).render(
  <Classicy>{/* your ClassicyApp components */}</Classicy>,
);
```

Third, tell Vite to leave Classicy's packages alone. Each package's fonts,
art and sounds are files its code references, which Vite's dependency
pre-bundling breaks. Exclude every Classicy package you load:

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

Supported browsers: Chrome and Edge 120+, Safari 16.2+, Firefox 113+.

Other bundlers, Tailwind and cascade layers, a strict Content Security
Policy, Next.js and server rendering, Jest, seeding a first visit's state
and the host props are in [Hosting Classicy](docs/HOSTING.md).

## Your first app

An app is a React component that wraps its windows in `ClassicyApp`. This
one has a single window with a button in it:

```tsx
import { ClassicyApp, ClassicyButton, ClassicyWindow } from "@classicy/classicy";
import appIcon from "./my-app.png";

export default function MyApp() {
  return (
    <ClassicyApp id="MyApp.app" name="MyApp" icon={appIcon} defaultWindow="myapp_main">
      <ClassicyWindow
        id="myapp_main"
        appId="MyApp.app"
        title="My App"
        icon={appIcon}
        initialSize={[400, 300]}
        initialPosition={["center", "center"]}
      >
        <ClassicyButton onClickFunc={() => alert("Hi")}>Click me</ClassicyButton>
      </ClassicyWindow>
    </ClassicyApp>
  );
}
```

Render `<MyApp />` inside `<Classicy>`. Without any more code it gets a
desktop icon, an entry in the Applications folder, a window that moves,
resizes, zooms and collapses, and its place saved across reloads.
[Building a Classicy App](docs/BUILDING-APPS.md) takes it from there.

## Documentation

- [Building a Classicy App](docs/BUILDING-APPS.md): the guide to writing
  apps (windows, menus, state, files, dialogs, sound, testing).
- [Agent Reference](docs/AGENT-REFERENCE.md): the complete public API, every
  component's props and every action, written for AI coding agents and for
  looking things up.
- [Hosting Classicy](docs/HOSTING.md): bundlers, styles, CSP, server
  rendering, first-visit state, the host props.
- [Appearance Packages](docs/APPEARANCE-PACKAGES.md): the three looks, and
  writing your own.
- [Upgrading](docs/UPGRADING.md): every release's notes, in order.
- [Contributing](CONTRIBUTING.md): building the repository, the tests, CI.
- [All the docs](docs/README.md), grouped; for coding agents working in this
  repository, [`AGENTS.md`](AGENTS.md).

`BUILDING-APPS.md`, `AGENT-REFERENCE.md` (with its sections in `reference/`),
`HOSTING.md`, `UPGRADING.md` (with its migration guides in `upgrading/`) and
the 4.0 release notes ship in the package, under
`node_modules/@classicy/classicy/docs/`: point your coding agent there.

## Upgrading

4.0.0 is a major release. Three things changed for a host:

- the UMD bundle ships under two names;
- every deprecated API is removed;
- windows drag as an outline under Platinum and System 7.

[`docs/RELEASE-NOTES-4.0.md`](docs/RELEASE-NOTES-4.0.md) has the migration
checklist. [`docs/UPGRADING.md`](docs/UPGRADING.md) lists every earlier
release's notes.

## Acknowledgments

[`HISTORY.md`](HISTORY.md) is the story of how Classicy came to be.

- New Dawn by [`Nathanael Gentry`](https://github.com/npjg)
- Scrollbars of the Classic Mac OS by [`Jessica Stokes (@ticky)`](https://github.com/ticky)
- [`after-dark-css`](https://github.com/bryanbraun/after-dark-css), for the basic System 7.1.1 interface and screen savers
- [`flyer`](https://www.masswerk.at/flyer/), for further inspiration
- Robin Casady, from the legendary [Casady & Greene](https://en.wikipedia.org/wiki/Casady_%26_Greene) for releasing ChicagoFLF into the public domain
- [Apple](https://www.apple.com), who maintains the copyright on the background patterns, icons and interface components
- [Microsoft](https://www.microsoft.com), who maintains the copyright on the Windows 95 and 98 icons, cursors, fonts, sounds, wallpapers, screen savers and interface components
- lou, for the [MS Sans Serif](https://fontstruct.com/fontstructions/show/1384746) and [MS Sans Serif Bold](https://fontstruct.com/fontstructions/show/1384862) FontStruct recreations the Windows 98 package ships (licensed [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)), and [`98.css`](https://github.com/jdan/98.css) (jdan), for their woff2 conversions

Classicy uses Microsoft's Windows 95 and 98 assets and Apple's Mac OS assets under the fair use doctrine.

## License

This software is provided free and in the public domain under [The Unlicense](https://unlicense.org/).
