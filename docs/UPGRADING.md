# Upgrading Classicy

This page tells you what to read before moving a host from one version of
Classicy to another. Two rules cover every upgrade:

- **Upgrade every package together.** Every Classicy package
  (`@classicy/classicy` and each `@classicy/appearance-*`) is released at
  one version: upgrade them together, to the same version.
- **Read every set of notes on the way.** Read the notes of every release
  between yours and the target, oldest first. Each lists its breaking
  changes with their migration steps.

This file ships with `@classicy/classicy` at
`node_modules/@classicy/classicy/docs/UPGRADING.md`, beside the 4.0 notes;
the others are in the repository.

## To 4.0 (from any 3.x)

The notes are [`RELEASE-NOTES-4.0.md`](RELEASE-NOTES-4.0.md). 4.0.0 is a
major release, with two changes that can break a host:

- The UMD bundle ships under two names: `dist/<name>.umd.cjs` for
  `require()` and `main`, and `dist/<name>.umd.js` for `<script>` tags and
  CDNs.
- Every deprecated API is removed.

Work through its [Migration](RELEASE-NOTES-4.0.md#migration) checklist
first. Then read its [Changes](RELEASE-NOTES-4.0.md#changes), the behavior
every host sees without changing a line. Among them: windows drag as an
outline under Platinum and System 7, the first click in an inactive window
only activates it, and the Apple menu is sorted.

## To 4.8 (from 4.0 or later)

The notes are
[`RELEASE-NOTES-4.8.md`](https://github.com/robbiebyrd/classicy/blob/main/docs/RELEASE-NOTES-4.8.md).
4.8.0 is a minor release. It adds pop-up windows, utility windows titled down
the left side, small scroll bars, a choice of scroll arrow layouts, a zoom box
that shows its direction, a command that converts a Kaleidoscope scheme into an
Appearance Package, and 55 more kinds of system icon. Read its "What changes
without asking". Among them:

- `windowType` has a third value, `"popup"`, which code that switches over it
  exhaustively must handle.
- Under Platinum a utility window's scroll bars are 11 pixels thick, where
  they were 7.
- The Themes tab has no Smart Scrolling check box; under Platinum a menu of
  scroll arrow layouts takes its place.

The converter, `@classicy/kaleidoscope-converter`, is a sixth package. You run
it yourself, and no other package depends on it.

Then work through its
[Migration](https://github.com/robbiebyrd/classicy/blob/main/docs/RELEASE-NOTES-4.8.md#migration):
what you must change, and which new parts an existing app gains from.

## Every release with notes, oldest first

Find the row your current version is in, and read from there down. The
last column says, in a line, what that release asks of a host.

| From | To | Notes | What a host must know |
|---|---|---|---|
| 2.1.x | 3.0 | [`RELEASE-NOTES-APPEARANCE-PACKAGES.md`](https://github.com/robbiebyrd/classicy/blob/main/docs/RELEASE-NOTES-APPEARANCE-PACKAGES.md) | The package is renamed and the look moves to a package of its own. The longest migration: read it whole. See the note below |
| 3.0.x | 3.1 | [`RELEASE-NOTES-3.1.md`](https://github.com/robbiebyrd/classicy/blob/main/docs/RELEASE-NOTES-3.1.md) | The screen savers (and their logo registry) ship with `@classicy/appearance-platinum`; a host importing one from `@classicy/classicy` changes the import specifier |
| 3.4.x | 3.5 | [`RELEASE-NOTES-3.5.md`](https://github.com/robbiebyrd/classicy/blob/main/docs/RELEASE-NOTES-3.5.md) | The System 7 package, and the core capabilities it brought (per-theme asset variants, 16 px icon images, alert sounds from the sound pack, Classicy's own scroll bars); `ClassicyControlGroup` no longer paints its title's background inline |
| 3.6.x | 3.7 | [`RELEASE-NOTES-3.7.md`](https://github.com/robbiebyrd/classicy/blob/main/docs/RELEASE-NOTES-3.7.md) | Smaller packages, and PDFs render on every supported browser. Most hosts change nothing. See the note below |
| 3.7.x | 3.8 | [`RELEASE-NOTES-3.8.md`](https://github.com/robbiebyrd/classicy/blob/main/docs/RELEASE-NOTES-3.8.md) | The Windows 98 package; a host that does not load it sees Help as one menu in every package, and a few Finder and menu behaviors Mac OS 8 had too |
| 3.8.x | 3.9 | [`RELEASE-NOTES-3.9.md`](https://github.com/robbiebyrd/classicy/blob/main/docs/RELEASE-NOTES-3.9.md) | `create-classicy`, a fifth package that starts a new app (`npm create classicy`); nothing changes for an existing host |
| 3.x | 4.0 | [`RELEASE-NOTES-4.0.md`](RELEASE-NOTES-4.0.md) | Above |
| 4.7.x | 4.8 | [`RELEASE-NOTES-4.8.md`](https://github.com/robbiebyrd/classicy/blob/main/docs/RELEASE-NOTES-4.8.md) | Above |

**To 3.0.** What changed:

- The package is renamed to `@classicy/classicy`.
- The look moved to `@classicy/appearance-platinum`, which a host imports.
- Vite hosts exclude both from `optimizeDeps`.
- State classes, cascade layers, system art, cursors and theme knobs all
  changed.

**To 3.7.** What changed:

- Smaller packages: sound sprites in ogg and m4a only, no declaration maps,
  WebP art.
- PDFs render on the browsers at Classicy's floor. (Every release from
  0.71.6 through 3.6.0 drew no page there.)
- The Trash folder's icon follows the active package.

**Releases with no notes.** The releases between these (3.2 to 3.4, 3.6,
3.10, 3.11 and 4.1 to 4.7) have no notes of their own: upgrading across
them, read the notes on either side.

**From 0.x.** `apps[id].windows` became a record keyed by window id in 1.0.
Saved state is converted on load (`migrateClassicyState`), but code that
treated it as an array moves to `getAppWindow`, `listAppWindows` and the
other helpers
([AGENT-REFERENCE §2, "Upgrading from 0.x"](reference/02-store-dispatch-events.md#upgrading-from-0x)).

## Migration guides

These are the step-by-step guides for the breaking changes of 2.x to 3.0,
which the 3.0 notes link to. Each takes one change and walks through it.
Each ships beside this file, in `upgrading/`:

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
