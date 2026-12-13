# Upgrading Classicy

Every Classicy package (`@classicy/classicy` and each
`@classicy/appearance-*`) is released at one version: upgrade them together,
to the same version. Read the notes of every release between yours and the
target, oldest first; each lists its breaking changes with their migration
steps. This file ships with `@classicy/classicy` at
`node_modules/@classicy/classicy/docs/UPGRADING.md`, beside the 4.0 notes;
the older notes are in the repository.

## To 4.0 (from any 3.x)

[`RELEASE-NOTES-4.0.md`](RELEASE-NOTES-4.0.md). 4.0.0 is a major release:
the UMD bundle ships under two names (`dist/<name>.umd.cjs` for `require()`
and `main`, `dist/<name>.umd.js` for `<script>` tags and CDNs), and every
deprecated API is removed. Work through its
[Migration](RELEASE-NOTES-4.0.md#migration) checklist, then read its
[Changes](RELEASE-NOTES-4.0.md#changes), the behavior every host sees
without changing a line (windows drag as an outline under Platinum and
System 7, the first click in an inactive window only activates it, the Apple
menu is sorted, and more).

## Every release with notes, oldest first

| From | To | Notes | What a host must know |
|---|---|---|---|
| 2.1.x | 3.0 | [`RELEASE-NOTES-APPEARANCE-PACKAGES.md`](https://github.com/robbiebyrd/classicy/blob/main/docs/RELEASE-NOTES-APPEARANCE-PACKAGES.md) | The package is renamed to `@classicy/classicy`; the look moved to `@classicy/appearance-platinum`, which a host imports; Vite hosts exclude both from `optimizeDeps`; state classes, cascade layers, system art, cursors and theme knobs. The longest migration: read it whole |
| 3.0.x | 3.1 | [`RELEASE-NOTES-3.1.md`](https://github.com/robbiebyrd/classicy/blob/main/docs/RELEASE-NOTES-3.1.md) | The screen savers (and their logo registry) ship with `@classicy/appearance-platinum`; a host importing one from `@classicy/classicy` changes the import specifier |
| 3.4.x | 3.5 | [`RELEASE-NOTES-3.5.md`](https://github.com/robbiebyrd/classicy/blob/main/docs/RELEASE-NOTES-3.5.md) | The System 7 package, and the core capabilities it brought (per-theme asset variants, 16 px icon images, alert sounds from the sound pack, Classicy's own scroll bars); `ClassicyControlGroup` no longer paints its title's background inline |
| 3.6.x | 3.7 | [`RELEASE-NOTES-3.7.md`](https://github.com/robbiebyrd/classicy/blob/main/docs/RELEASE-NOTES-3.7.md) | Smaller packages (sound sprites in ogg and m4a only, no declaration maps, WebP art), PDFs render on the browsers at Classicy's floor (every release from 0.71.6 through 3.6.0 drew no page there), the Trash folder's icon follows the active package. Most hosts change nothing |
| 3.7.x | 3.8 | [`RELEASE-NOTES-3.8.md`](https://github.com/robbiebyrd/classicy/blob/main/docs/RELEASE-NOTES-3.8.md) | The Windows 98 package; a host that does not load it sees Help as one menu in every package, and a few Finder and menu behaviors Mac OS 8 had too |
| 3.8.x | 3.9 | [`RELEASE-NOTES-3.9.md`](https://github.com/robbiebyrd/classicy/blob/main/docs/RELEASE-NOTES-3.9.md) | `create-classicy`, a fifth package that starts a new app (`npm create classicy`); nothing changes for an existing host |
| 3.x | 4.0 | [`RELEASE-NOTES-4.0.md`](RELEASE-NOTES-4.0.md) | Above |

The releases between these (3.2 to 3.4, 3.6, 3.10 and 3.11) have no notes of
their own: upgrading across them, read the notes on either side.

From 0.x: `apps[id].windows` became a record keyed by window id in 1.0.
Saved state is converted on load (`migrateClassicyState`), but code that
treated it as an array moves to `getAppWindow`, `listAppWindows` and the
other helpers (AGENT-REFERENCE §2, "Upgrading from 0.x").

## Migration guides

The step-by-step guides for the breaking changes of 2.x to 3.0, which the
3.0 notes link to. Each ships beside this file, in `upgrading/`:

- [Migrating to the scoped packages](upgrading/scoped-packages.md): the
  package `classicy` became `@classicy/classicy`.
- [Migrating to Appearance Packages](upgrading/appearance-packages.md): the
  look moved to `@classicy/appearance-platinum`, which a host imports.
- [Migrating to the shared vocabulary](upgrading/shared-vocabulary.md):
  state classes and part attributes.
- [Migrating icon overrides](upgrading/icon-overrides.md): the per-package
  asset registry.
- [Package knobs and the pixel-literal purge (Part H)](upgrading/package-knobs-part-h.md):
  theme knobs that replaced fixed sizes.
