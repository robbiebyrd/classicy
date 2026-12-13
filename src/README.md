# src/

The source of `@classicy/classicy`, the framework. How it works is in
[`docs/architecture/`](../docs/architecture/README.md); its public API is
[`docs/AGENT-REFERENCE.md`](../docs/AGENT-REFERENCE.md).

- `index.ts`: the package's entry (a generated barrel, never hand-edited).
- `Appearance/`: themes, the Appearance Package registry, the asset
  registry, knobs and derivations, and the SCSS vocabulary
  (`Appearance/vocabulary/`, published as `@classicy/classicy/scss/*`).
- `SystemFolder/`: the desktop and everything on it.
  - `SystemResources/`: the components and their mechanisms, one folder
    each (Window, Menu, Desktop, Button, File, Taskbar, …).
  - `ControlPanels/`: the managers and control panels, among them
    `AppManager/` (the store, reducer and persistence) and
    `AppearanceManager/`.
  - `Extensions/`: Apple Guide, the Application Switcher, the screen saver.
  - `Finder/`, `FindFile/`: the Finder and Find File.
  - `SimpleText/`, `HyperCard/`, `PDFViewer/`, `QuickTime/`, `WebViewer/`,
    `Calculator/`: the bundled apps.
  - `ClassicyBundledApps.internal.ts`: registers the bundled apps.
- `__tests__/`: test setup and shared test helpers.
