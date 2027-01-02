# Classicy — Public API Reference for AI Agents

This document describes the public interface of the `@classicy/classicy` npm package for
coding agents working in **consumer** applications (apps that install and use
Classicy). It covers every UI component, the app registration interface, event
and icon registration, and the other extension seams the package exposes.

Classicy is a React/TypeScript UI framework that draws the classic desktops:
Mac OS 8 (Platinum), System 7 and Windows 98, each an Appearance Package
over one framework. It gives a desktop, menu bar, windows and a full set of
controls, plus built-in apps (Finder, Find File, SimpleText, HyperCard, PDF
Viewer, Movie Player, Picture Viewer, Web Viewer, Calculator, Apple Guide,
the Application Switcher and the control panels; §4.10).

- Packages, all released at one version (install the ones you use at the
  same version, and upgrade them together):
  - `@classicy/classicy`: the framework (ES + UMD builds, TypeScript types
    included). It registers no look of its own.
  - `@classicy/appearance-platinum`, `@classicy/appearance-system7`,
    `@classicy/appearance-windows98`: the Platinum (Mac OS 8), System 7 and
    Windows 98 looks, each an Appearance Package (ES + UMD builds, types
    included) a host imports once at its entry (§8, "Appearance Packages").
  - `create-classicy`: the `npm create classicy` scaffolder for a new app
    (§1).
  - `@classicy/kaleidoscope-converter`: a command that converts a
    Kaleidoscope scheme into an Appearance Package. Run it with `npx`; an app
    installs the package it writes, not the command.
- License: Unlicense
- Peer dependencies you must install: `react` (18 or 19) and `react-dom`
  (`@types/react` is an optional peer). `zustand`, `immer`,
  `@tanstack/react-table` and `react-player` are the core's own dependencies.
  Each Appearance Package peer-depends on `@classicy/classicy`, so all
  resolve to one copy of the registries.
- Host setup in prose (bundlers, CSP, server rendering, first-visit state):
  [`HOSTING.md`](HOSTING.md); release notes and upgrade order:
  [`UPGRADING.md`](UPGRADING.md). Both ship beside this file.

**Writing an app rather than looking up an API?** Read
[`BUILDING-APPS.md`](BUILDING-APPS.md) instead — it is the narrative,
step-by-step version of §3 here, and covers the failure modes (prefix
collisions, menu memoization, window id collisions, persistence) that this
reference only names.

## Sections

This file is the index. Each section lives in its own file under
`reference/`, numbered as before, so a citation such as "AGENT-REFERENCE
§8" names a file below (a § with parts, such as 4 and 8, has a file for
its opening and one per part), and one such as `§4.1, "Zoom rectangles"`
names a part, listed under [Named parts](#named-parts). Reading the package
from `node_modules`? Open the file for the § you need: they ship beside
this one, in `docs/reference/` and `docs/upgrading/`.

| § | Section | File |
|---|---|---|
| 1 | Installation & Setup | [`reference/01-installation-and-setup.md`](reference/01-installation-and-setup.md) |
| 2 | Core Concepts: Store, Dispatch, Events | [`reference/02-store-dispatch-events.md`](reference/02-store-dispatch-events.md) |
| 3 | Building an App | [`reference/03-building-an-app.md`](reference/03-building-an-app.md) |
| 4 | UI Component Reference | [`reference/04-components.md`](reference/04-components.md) |
| 4.1 | Windows | [`reference/04-01-windows.md`](reference/04-01-windows.md) |
| 4.2 | Buttons & toggles | [`reference/04-02-buttons-and-toggles.md`](reference/04-02-buttons-and-toggles.md) |
| 4.3 | Text & value inputs | [`reference/04-03-text-and-value-inputs.md`](reference/04-03-text-and-value-inputs.md) |
| 4.4 | Labels, grouping, display | [`reference/04-04-labels-grouping-display.md`](reference/04-04-labels-grouping-display.md) |
| 4.5 | Menus | [`reference/04-05-menus.md`](reference/04-05-menus.md) |
| 4.6 | Alerts & dialogs | [`reference/04-06-alerts-and-dialogs.md`](reference/04-06-alerts-and-dialogs.md) |
| 4.7 | Desktop & shell | [`reference/04-07-desktop-and-shell.md`](reference/04-07-desktop-and-shell.md) |
| 4.8 | Balloon help | [`reference/04-08-balloon-help.md`](reference/04-08-balloon-help.md) |
| 4.9 | QuickTime media primitives | [`reference/04-09-quicktime-media-primitives.md`](reference/04-09-quicktime-media-primitives.md) |
| 4.10 | Built-in apps | [`reference/04-10-built-in-apps.md`](reference/04-10-built-in-apps.md) |
| 4.11 | Notifications (the Notification Manager) | [`reference/04-11-notifications.md`](reference/04-11-notifications.md) |
| 4.12 | The Application Switcher | [`reference/04-12-application-switcher.md`](reference/04-12-application-switcher.md) |
| 5 | Asset registries | [`reference/05-asset-registries.md`](reference/05-asset-registries.md) |
| 6 | Untrusted Actions (HyperCard script safety) | [`reference/06-untrusted-actions.md`](reference/06-untrusted-actions.md) |
| 7 | File System & Sync Adapters | [`reference/07-file-system-and-sync-adapters.md`](reference/07-file-system-and-sync-adapters.md) |
| 8 | Theming | [`reference/08-theming.md`](reference/08-theming.md) |
| 8 | Custom themes and color edits | [`reference/08-01-custom-themes-and-color-edits.md`](reference/08-01-custom-themes-and-color-edits.md) |
| 8 | Appearance Packages | [`reference/08-02-appearance-packages.md`](reference/08-02-appearance-packages.md) |
| 8 | Layout declarations | [`reference/08-03-layout-declarations.md`](reference/08-03-layout-declarations.md) |
| 8 | Theme files (save / load) | [`reference/08-04-theme-files.md`](reference/08-04-theme-files.md) |
| 8 | Theme links (share by link) | [`reference/08-05-theme-links.md`](reference/08-05-theme-links.md) |
| 8 | Appearance Manager tabs | [`reference/08-06-appearance-manager-tabs.md`](reference/08-06-appearance-manager-tabs.md) |
| 8 | CSS custom properties | [`reference/08-07-css-custom-properties.md`](reference/08-07-css-custom-properties.md) |
| 9 | Analytics | [`reference/09-analytics.md`](reference/09-analytics.md) |
| 10 | Sound | [`reference/10-sound.md`](reference/10-sound.md) |
| 11 | Other Extension Seams | [`reference/11-extension-seams.md`](reference/11-extension-seams.md) |
| 12 | Date & Time (Virtual Clock) | [`reference/12-date-and-time.md`](reference/12-date-and-time.md) |
| 13 | URL Opening & Web Shortcuts | [`reference/13-url-opening.md`](reference/13-url-opening.md) |
| 14 | Rules & Gotchas for Agents | [`reference/14-rules-and-gotchas.md`](reference/14-rules-and-gotchas.md) |
| 15 | Visual Parity Checks (repository tooling) | [`reference/15-visual-parity-checks.md`](reference/15-visual-parity-checks.md) |

## Named parts

A citation such as `§8, "Icon dimming"` names a part of a section: a
heading, or a paragraph that opens with that name in bold or before a
colon. Every part this repository cites by name is listed here, with the
file that holds it, linked to the heading it is under.

| Part | § | File |
|---|---|---|
| Cascade layers (overriding Classicy styles) | §1 | [`reference/01-installation-and-setup.md`](reference/01-installation-and-setup.md#cascade-layers-overriding-classicy-styles) |
| Classicy (the one root tag) | §1 | [`reference/01-installation-and-setup.md`](reference/01-installation-and-setup.md#classicy-the-one-root-tag) |
| ClassicyAppManagerProvider props (root provider) | §1 | [`reference/01-installation-and-setup.md`](reference/01-installation-and-setup.md#classicyappmanagerprovider-props-root-provider) |
| Installation & Setup | §1 | [`reference/01-installation-and-setup.md`](reference/01-installation-and-setup.md#1-installation--setup) |
| One tab at a time | §1 | [`reference/01-installation-and-setup.md`](reference/01-installation-and-setup.md#classicyappmanagerprovider-props-root-provider) |
| Server rendering (Next.js, Remix, Astro) | §1 | [`reference/01-installation-and-setup.md`](reference/01-installation-and-setup.md#1-installation--setup) |
| Which format to use | §1 | [`reference/01-installation-and-setup.md`](reference/01-installation-and-setup.md#1-installation--setup) |
| Upgrading from 0.x | §2 | [`reference/02-store-dispatch-events.md`](reference/02-store-dispatch-events.md#upgrading-from-0x) |
| Quitting with unsaved work | §3 | [`reference/03-building-an-app.md`](reference/03-building-an-app.md#classicyapp-app-container) |
| A window keeps to the work area | §4.1 | [`reference/04-01-windows.md`](reference/04-01-windows.md#zoom-rectangles) |
| Application-modal dialogs | §4.1 | [`reference/04-01-windows.md`](reference/04-01-windows.md#dragging-the-desktops-box-and-the-keyboard) |
| Dialog and message box captions | §4.1 | [`reference/04-01-windows.md`](reference/04-01-windows.md#dragging-the-desktops-box-and-the-keyboard) |
| Dragging, the desktop's box and the keyboard | §4.1 | [`reference/04-01-windows.md`](reference/04-01-windows.md#dragging-the-desktops-box-and-the-keyboard) |
| Frame-edge sizing | §4.1 | [`reference/04-01-windows.md`](reference/04-01-windows.md#zoom-rectangles) |
| Maximize and restore | §4.1 | [`reference/04-01-windows.md`](reference/04-01-windows.md#zoom-rectangles) |
| Minimize | §4.1 | [`reference/04-01-windows.md`](reference/04-01-windows.md#zoom-rectangles) |
| Platinum's window chrome (Mac OS 8.5, else 8.1) | §4.1 | [`reference/04-01-windows.md`](reference/04-01-windows.md#platinums-window-chrome-mac-os-85-else-81) |
| Pop-up windows | §4.1 | [`reference/04-01-windows.md`](reference/04-01-windows.md#pop-up-windows) |
| The caption's double-click | §4.1 | [`reference/04-01-windows.md`](reference/04-01-windows.md#zoom-rectangles) |
| The window pop-up (system) menu | §4.1 | [`reference/04-01-windows.md`](reference/04-01-windows.md#zoom-rectangles) |
| Zoom rectangles | §4.1 | [`reference/04-01-windows.md`](reference/04-01-windows.md#zoom-rectangles) |
| `ClassicyScrollArea` | §4.4 | [`reference/04-04-labels-grouping-display.md`](reference/04-04-labels-grouping-display.md#44-labels-grouping-display) |
| Menu keyboard and press tracking | §4.5 | [`reference/04-05-menus.md`](reference/04-05-menus.md#45-menus) |
| The bar under a modal | §4.5 | [`reference/04-05-menus.md`](reference/04-05-menus.md#45-menus) |
| Where menus open | §4.5 | [`reference/04-05-menus.md`](reference/04-05-menus.md#45-menus) |
| The Application menu's title | §4.12 | [`reference/04-12-application-switcher.md`](reference/04-12-application-switcher.md#412-the-application-switcher) |
| A core icon URL stands for its key | §5 | [`reference/05-asset-registries.md`](reference/05-asset-registries.md#reading-the-rule) |
| Asset registries | §5 | [`reference/05-asset-registries.md`](reference/05-asset-registries.md#5-asset-registries) |
| CSS variables | §5 | [`reference/05-asset-registries.md`](reference/05-asset-registries.md#css-variables) |
| Migrating icon overrides (breaking change) | §5 | [`upgrading/icon-overrides.md`](upgrading/icon-overrides.md#migrating-icon-overrides-breaking-change) |
| Migrating to Appearance Packages (breaking change) | §5 | [`upgrading/appearance-packages.md`](upgrading/appearance-packages.md#migrating-to-appearance-packages-breaking-change) |
| Migrating to the scoped packages (breaking change) | §5 | [`upgrading/scoped-packages.md`](upgrading/scoped-packages.md#migrating-to-the-scoped-packages-breaking-change) |
| Migrating to the shared vocabulary (breaking change) | §5 | [`upgrading/shared-vocabulary.md`](upgrading/shared-vocabulary.md#migrating-to-the-shared-vocabulary-breaking-change) |
| Per-theme variants | §5 | [`reference/05-asset-registries.md`](reference/05-asset-registries.md#reading-the-rule) |
| System art | §5 | [`reference/05-asset-registries.md`](reference/05-asset-registries.md#system-art) |
| Upgrading: package knobs and the pixel-literal purge (Part H) | §5 | [`upgrading/package-knobs-part-h.md`](upgrading/package-knobs-part-h.md#upgrading-package-knobs-and-the-pixel-literal-purge-part-h) |
| Browse UI | §7 | [`reference/07-file-system-and-sync-adapters.md`](reference/07-file-system-and-sync-adapters.md#cut-copy-and-paste) |
| Cut, Copy and Paste | §7 | [`reference/07-file-system-and-sync-adapters.md`](reference/07-file-system-and-sync-adapters.md#cut-copy-and-paste) |
| Mirroring the desktop state | §7 | [`reference/07-file-system-and-sync-adapters.md`](reference/07-file-system-and-sync-adapters.md#mirroring-the-desktop-state) |
| Mirroring to a backend | §7 | [`reference/07-file-system-and-sync-adapters.md`](reference/07-file-system-and-sync-adapters.md#mirroring-to-a-backend) |
| Property sheets | §7 | [`reference/07-file-system-and-sync-adapters.md`](reference/07-file-system-and-sync-adapters.md#property-sheets) |
| Selection rectangle | §7 | [`reference/07-file-system-and-sync-adapters.md`](reference/07-file-system-and-sync-adapters.md#selection-rectangle) |
| A theme drawn under another package | §8 | [`reference/08-07-css-custom-properties.md`](reference/08-07-css-custom-properties.md#css-custom-properties) |
| App display overrides | §8 | [`reference/08-02-appearance-packages.md`](reference/08-02-appearance-packages.md#app-display-overrides) |
| Appearance Manager tabs | §8 | [`reference/08-06-appearance-manager-tabs.md`](reference/08-06-appearance-manager-tabs.md#appearance-manager-tabs) |
| Appearance Packages | §8 | [`reference/08-02-appearance-packages.md`](reference/08-02-appearance-packages.md#appearance-packages) |
| Color helpers | §8 | [`reference/08-07-css-custom-properties.md`](reference/08-07-css-custom-properties.md#css-custom-properties) |
| CSS custom properties | §8 | [`reference/08-07-css-custom-properties.md`](reference/08-07-css-custom-properties.md#css-custom-properties) |
| Custom themes and color edits | §8 | [`reference/08-01-custom-themes-and-color-edits.md`](reference/08-01-custom-themes-and-color-edits.md#custom-themes-and-color-edits) |
| Desktop icon overrides | §8 | [`reference/08-02-appearance-packages.md`](reference/08-02-appearance-packages.md#desktop-icon-overrides) |
| Dither vocabulary | §8 | [`reference/08-02-appearance-packages.md`](reference/08-02-appearance-packages.md#system-7) |
| Glyphs and colors a package supplies | §8 | [`reference/08-02-appearance-packages.md`](reference/08-02-appearance-packages.md#appearance-packages) |
| Icon dimming | §8 | [`reference/08-02-appearance-packages.md`](reference/08-02-appearance-packages.md#icon-dimming) |
| Layout declarations | §8 | [`reference/08-03-layout-declarations.md`](reference/08-03-layout-declarations.md#layout-declarations) |
| Named derivations | §8 | [`reference/08-07-css-custom-properties.md`](reference/08-07-css-custom-properties.md#css-custom-properties) |
| Overriding sizes from a host | §8 | [`reference/08-07-css-custom-properties.md`](reference/08-07-css-custom-properties.md#css-custom-properties) |
| Package color families | §8 | [`reference/08-07-css-custom-properties.md`](reference/08-07-css-custom-properties.md#css-custom-properties) |
| Package font families | §8 | [`reference/08-07-css-custom-properties.md`](reference/08-07-css-custom-properties.md#css-custom-properties) |
| Package hooks | §8 | [`reference/08-02-appearance-packages.md`](reference/08-02-appearance-packages.md#package-hooks) |
| Package knob families | §8 | [`reference/08-07-css-custom-properties.md`](reference/08-07-css-custom-properties.md#css-custom-properties) |
| Reserved names | §8 | [`reference/08-07-css-custom-properties.md`](reference/08-07-css-custom-properties.md#css-custom-properties) |
| Scroll arrow layouts | §8 | [`reference/08-02-appearance-packages.md`](reference/08-02-appearance-packages.md#appearance-packages) |
| Shown paths | §8 | [`reference/08-02-appearance-packages.md`](reference/08-02-appearance-packages.md#shown-paths) |
| Small scroll bars | §8 | [`reference/08-02-appearance-packages.md`](reference/08-02-appearance-packages.md#appearance-packages) |
| System 7 | §8 | [`reference/08-02-appearance-packages.md`](reference/08-02-appearance-packages.md#system-7) |
| The startup disk's name | §8 | [`reference/08-02-appearance-packages.md`](reference/08-02-appearance-packages.md#the-startup-disks-name) |
| Theme files (save / load) | §8 | [`reference/08-04-theme-files.md`](reference/08-04-theme-files.md#theme-files-save--load) |
| Theme links (share by link) | §8 | [`reference/08-05-theme-links.md`](reference/08-05-theme-links.md#theme-links-share-by-link) |
| Theming | §8 | [`reference/08-theming.md`](reference/08-theming.md#8-theming) |
| Window menu bars | §8 | [`reference/08-03-layout-declarations.md`](reference/08-03-layout-declarations.md#layout-declarations) |
| Windows 98 | §8 | [`reference/08-02-appearance-packages.md`](reference/08-02-appearance-packages.md#windows-98) |
| Sound | §10 | [`reference/10-sound.md`](reference/10-sound.md#10-sound) |
| Find File | §11 | [`reference/11-extension-seams.md`](reference/11-extension-seams.md#find-file-and-search-sources) |
| Find File and search sources | §11 | [`reference/11-extension-seams.md`](reference/11-extension-seams.md#find-file-and-search-sources) |
| Recent Items (Apple Menu Options) | §11 | [`reference/11-extension-seams.md`](reference/11-extension-seams.md#recent-items-apple-menu-options) |
| Clock persistence | §12 | [`reference/12-date-and-time.md`](reference/12-date-and-time.md#12-date--time-virtual-clock) |

## Moved migration guides

The breaking-change guides that were part of §5 are under `upgrading/`,
linked from [`UPGRADING.md`](UPGRADING.md):

- [Migrating to Appearance Packages (breaking change)](upgrading/appearance-packages.md)
- [Migrating icon overrides (breaking change)](upgrading/icon-overrides.md)
- [Upgrading: package knobs and the pixel-literal purge (Part H)](upgrading/package-knobs-part-h.md)
- [Migrating to the scoped packages (breaking change)](upgrading/scoped-packages.md)
- [Migrating to the shared vocabulary (breaking change)](upgrading/shared-vocabulary.md)
