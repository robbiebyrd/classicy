[Upgrading](../UPGRADING.md)

### Migrating to the scoped packages (breaking change)

The framework was published as `classicy` through 2.x. It is
`@classicy/classicy` now, and the Platinum look is a second package,
`@classicy/appearance-platinum`. The unscoped name stops at 2.x; do not mix
the two in one dependency tree.

1. Swap the dependency: `pnpm remove classicy`, then
   `pnpm add @classicy/classicy @classicy/appearance-platinum` (same version).
2. Rewrite every specifier, including the ones inside strings: imports and
   re-exports, deep paths (`classicy/dist/classicy.css`, `classicy/scss/*`,
   `classicy/fonts`), `vi.mock("classicy", …)`,
   `importOriginal<typeof import("classicy")>()` and `optimizeDeps` lists. Run
   this from the repository root, then read the diff (a quoted word `classicy` that is
   not a specifier, such as a storage key, must stay). The command is for GNU
   sed; on macOS use `gsed`, or `perl -pi -e` with the same pattern:

   ```sh
   git grep -lE "['\"]classicy(['\"/])" -- . ':!pnpm-lock.yaml' \
     | xargs sed -i -E "s#(['\"])classicy(['\"/])#\1@classicy/classicy\2#g"
   ```

   The pass also turns `@use "classicy/scss/appearance"` (and `scrollbars`,
   `assets`) into a path that does not exist, because those partials moved to
   Platinum's package. Fix those lines by hand from the table in "Migrating to
   Appearance Packages" below.

3. Import `@classicy/appearance-platinum` once at the entry (§1).
4. Auto-bump tooling (Renovate, scripts, pnpm `minimumReleaseAgeExclude`) lists
   both names and moves them together.

The scoped names exist from 3.0.0 on; a lower range does not resolve.
