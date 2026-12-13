# AGENTS.md: create-classicy

The `npm create classicy` scaffolder. Read the root
[`AGENTS.md`](../../AGENTS.md) first; this file adds what is particular to
it. Its user-facing description is [`README.md`](README.md).

## Commands

```bash
pnpm --filter create-classicy exec vitest run   # its tests (a Node vitest project)
pnpm --filter create-classicy check:template    # scaffold, install from npm and build each template (network; not in CI)
```

## Rules

- It is a dependency-free Node CLI: `index.js`, which exports `scaffold()`
  for its tests. Keep it free of dependencies.
- It copies a template from the repository's `templates/` (`react-ts`):
  into the package at pack time (`prepack`, `scripts/copyTemplates.js`),
  and from `../../templates` in a checkout. `scripts/` is not published.
- A template is a working Platinum app, and the CLI rewrites three things
  in it: its `import "@classicy/appearance-platinum";` line, its
  `optimizeDeps.exclude` and its `<Classicy>`. Keep those as they are.
- It names the package after the directory, sets every `@classicy/*`
  dependency to `^` its own version, and seeds `defaultState`'s `packageId`
  when the first `--appearance` is not Platinum.
- It releases in lockstep with the other packages (`pnpm sync:versions`
  covers it); the root tsconfig excludes `templates/`.

## Where to read more

- [`docs/architecture/overview.md`](../../docs/architecture/overview.md):
  the workspace and how it is wired.
