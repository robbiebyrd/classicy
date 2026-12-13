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
    (below).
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
§8" or "§4.1, Zoom rectangles" names a file below (a § with parts, such as 4
and 8, has a file for its opening and one per part). Reading the package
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

## Moved migration guides

The breaking-change guides that were part of §5 are under `upgrading/`,
linked from [`UPGRADING.md`](UPGRADING.md):

- [Migrating to Appearance Packages (breaking change)](upgrading/appearance-packages.md)
- [Migrating icon overrides (breaking change)](upgrading/icon-overrides.md)
- [Upgrading: package knobs and the pixel-literal purge (Part H)](upgrading/package-knobs-part-h.md)
- [Migrating to the scoped packages (breaking change)](upgrading/scoped-packages.md)
- [Migrating to the shared vocabulary (breaking change)](upgrading/shared-vocabulary.md)
