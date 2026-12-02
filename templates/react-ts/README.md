# Classicy app

A [Classicy](https://github.com/robbiebyrd/classicy) application made with
`create-classicy`: React and Vite, drawing a classic desktop.

```sh
npm install
npm run dev       # http://localhost:5173
npm run build     # type-check and build to dist/
npm run preview   # serve the build
```

The desktop starts up, then shows your app's icon: double-click **Hello**
to open its window. Your app lives in `src/HelloApp/`:

- `HelloApp.tsx`: the app (`ClassicyApp`) and its window (`ClassicyWindow`),
  with a File menu that quits it.
- `HelloAppManifest.ts`: its manifest (`registerApp`), whose description is
  the desktop icon's balloon help. Reducers, actions and state go here.
- `hello.png`: its icon.

`src/main.tsx` imports the Appearance Packages, the looks Classicy draws
(Platinum for Mac OS 8, System 7, Windows 98), and mounts `<Classicy>` with
your apps inside. Every package imported is offered in the Appearance control
panel. Add one with `npm install @classicy/appearance-<id>` and an
`import "@classicy/appearance-<id>";` line, and add it to `optimizeDeps.exclude`
in `vite.config.ts`: the dev server must not pre-bundle Classicy's packages,
or their fonts, art and sounds will not load.

Keep every `@classicy/*` package at the same version: they are released
together.

Guides: [Building apps](https://github.com/robbiebyrd/classicy/blob/main/docs/BUILDING-APPS.md)
and the [API reference](https://github.com/robbiebyrd/classicy/blob/main/docs/AGENT-REFERENCE.md).
