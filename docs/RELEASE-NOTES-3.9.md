# Release notes: 3.9

A fifth package, `create-classicy`, starts a new Classicy application, as
`create-vite` does for Vite. Nothing in the four existing packages changes for
a host.

## New: `create-classicy`

```sh
npm create classicy@latest my-app
pnpm create classicy my-app
yarn create classicy my-app
npx create-classicy my-app
```

It copies a template from the repository's `templates/` (shipped inside the
package) and asks which Appearance Packages to install:

- **`react-ts`** (the only template, and the default): Vite, React and
  TypeScript, with `<Classicy>` mounted in `src/main.tsx` and one starter
  application, `src/HelloApp/` (a `ClassicyApp` with a window, a File menu
  that quits it, a `registerApp` manifest and an icon). Its `vite.config.ts`
  excludes the Classicy packages from the dev server's dependency
  pre-bundling, which they need (their fonts, art and sounds are files beside
  their bundles), and raises Vite's chunk-size warning past Classicy's size.
- **`--appearance <ids>`**: `platinum`, `system7`, `windows98`, comma
  separated, or `all` (default `platinum`). Each is installed, imported in
  `src/main.tsx` and excluded from pre-bundling. When the first is not
  Platinum, `<Classicy>` gets a `defaultState` seed of that package, so a
  first visit starts in it (Platinum, the default package id, otherwise wins
  whenever it is installed).
- **`--overwrite`** empties a directory that is not empty (keeping `.git`);
  **`--yes`** asks nothing. Without a terminal it never asks, and fails on a
  directory that is not empty.

Every `@classicy/*` dependency it writes is `^` its own version: the five
packages are released together, `create-classicy` last, once the other four
are listed on npm, so an app scaffolded the moment it appears installs.
It runs on Node `^20.19.0 || >=22.12.0`, the versions the template's Vite
takes, and the template declares the same. `push.yml` syncs its version on each bump,
`pnpm sync:versions` covers it, and its trusted publisher is bootstrapped like
the others' (`bin/npm-bootstrap-trusted-publishing.sh`, the placeholder
naming 3.9.0).

`pnpm --filter create-classicy check:template` scaffolds each template with
every look, installs it from npm and builds it; it needs the network and the
published packages, so CI runs the package's unit tests instead.

## Fixes after 3.9.0

- **No spurious sound error at startup.** A first visit that starts in a
  package other than Platinum (a `defaultState` seed, or Platinum not
  installed first) loaded Platinum's sound pack, then switched packs while it
  was still loading. The switch unloaded the half-loaded player, which logged
  "Failed to load audio sprite" ("Decoding audio data failed."), and built a
  second Platinum player for the sprites the new pack lacks, fetching the
  same sprite twice. A switch now keeps the default pack's player as that
  stand-in (and, switching back, makes the stand-in the player), and a
  player Classicy unloads on purpose logs no load error.
- **One highlighted item in Platinum's bevel pop-up menus.** With the
  keyboard on one item and the pointer resting on another, both were
  highlighted. Now the one highlighted is the item tracked by whichever
  moved last: the pointer's item once the pointer moves, the arrows' item
  after an arrow key, until the pointer moves again (the pop-up carries the
  `focused` state meanwhile, as a menu's own keyboard tracking does).
