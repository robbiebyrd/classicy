# Contributing to Classicy

Thank you for considering contributing to Classicy! Every contribution helps, whether it is reporting a bug, improving documentation, or submitting new code.

## Code of Conduct

This project and everyone participating in it are governed by our [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code.

## How Can I Contribute?

### Reporting Bugs
Before creating a bug report, please check the existing issues to avoid duplicates. When opening a new issue, include:
* **A clear, descriptive title** summarizing the problem.
* **Steps to reproduce** the exact behavior.
* **Expected vs. actual behavior** explaining what should happen and what happened instead.
* **Environment details** such as your operating system, browser, or runtime version.

### Suggesting Enhancements
Enhancement suggestions are tracked as GitHub issues. Create an issue and provide:
* **A clear summary** of the proposed feature and the problem it solves.
* **Examples** of how the feature would work or look in practice.

### Pull Requests
1. **Fork the repository** and create your branch from `main` (e.g., `git checkout -b fix/issue-description`).
2. **Set up your local environment** as [Building locally](#building-locally) describes (`pnpm install`).
3. **Make your changes**, keeping commits focused on a single concern.
4. **Add or update tests** to cover your changes, and verify the existing test suite passes.
5. **Run CI's five checks** ([below](#the-checks-ci-runs)) before you push.
6. **Open a Pull Request** with a clear description of your changes and link any relevant issues (e.g., `Fixes #123`).

## Building locally

This project uses [pnpm](https://pnpm.io/) (enable it with `corepack enable`)
and [mise](https://mise.jdx.dev/) for its tool versions (`mise.toml`: Node 24,
and ffmpeg for the audio sprites). The repository is a pnpm workspace:

| Path | Package |
|---|---|
| `.` (root) | `@classicy/classicy`, the framework |
| `packages/appearance/platinum` | `@classicy/appearance-platinum` |
| `packages/appearance/system7` | `@classicy/appearance-system7` |
| `packages/appearance/windows98` | `@classicy/appearance-windows98` |
| `packages/create-classicy` | `create-classicy`, the `npm create classicy` scaffolder (its templates are in `templates/`) |
| `packages/kaleidoscope-converter` | `@classicy/kaleidoscope-converter`, the command that converts a Kaleidoscope scheme into an Appearance Package |
| `example/` | the demo app, which uses the workspace's packages with no linking step |
| `storybook/` | the component showcase |

```sh
pnpm install          # every workspace member
pnpm build:source     # build the core, then each Appearance Package (the packages need the core's declarations)
pnpm build            # the audio sprites, then build:source
pnpm build:watch      # rebuild the source and the sprites on every change
pnpm preview          # the example app's dev server, on the library's source (http://localhost:5173)
pnpm storybook        # the Storybook dev server
```

`pnpm preview` serves the example app with Vite's dev server at
http://localhost:5173, reading the library's and the packages' source
directly, so an edit shows without a rebuild; the example's production build
(`pnpm --filter classicy-example build`) uses the built packages, so run
`pnpm build:source` first. The example's Browser app needs the TimeMachine
proxy: [`example/README.md`](example/README.md#timemachine-proxy-setup)
sets it up with Docker Compose.

## Tests

`pnpm test` runs Vitest over the core and, as projects of their own, each
Appearance Package, `create-classicy` and the Kaleidoscope converter. To run
one package's tests:
`pnpm --filter @classicy/appearance-platinum exec vitest run` (likewise
`appearance-system7`, `appearance-windows98` and `create-classicy`; for the
converter, which has two projects,
`pnpm --filter @classicy/kaleidoscope-converter run test`), or name test files:
`pnpm exec vitest run <paths>`. Vitest does not type-check, so build before you
push. The converter also has checks in a real browser that CI does not run:
[its guide](packages/kaleidoscope-converter/AGENTS.md#commands) lists them.

## The checks CI runs

Every pull request and push to `main` runs these five
(`.github/workflows/ci.yml`) in parallel jobs (the tests split across four
shards, the build independent of the tests, and a `CI passed` roll-up); run
them locally before you push:

```sh
pnpm lint                     # Biome, plus the SCSS pixel-literal gate
pnpm exec tsc --noEmit -p .   # the library's types
pnpm storybook:typecheck      # the stories, under the strict storybook/tsconfig.json
pnpm test                     # every Vitest project
pnpm build:source && pnpm --filter classicy-example build   # the packages, then the example app against them
```

`pnpm lint:fix` rewrites files; scope it to the files you touched
(`pnpm exec biome check --write -- <paths>`).

## Where things are documented

- [`AGENTS.md`](AGENTS.md): start here. What the repository is, its
  commands and CI checks, the rules every change follows (no literal pixels
  or colors in SCSS, no `!important`, generated barrels and vocabulary,
  and the rest) and where each topic lives. `CLAUDE.md` imports it, and
  each package has its own `AGENTS.md`.
- [`docs/architecture/`](docs/architecture/README.md): how Classicy works
  inside, one file per topic.
- [`docs/AGENT-REFERENCE.md`](docs/AGENT-REFERENCE.md), the index of
  `docs/reference/`, and [`docs/BUILDING-APPS.md`](docs/BUILDING-APPS.md):
  the public API. A change to public behavior updates them.
- Release notes: `docs/RELEASE-NOTES-*.md`, indexed by
  [`docs/UPGRADING.md`](docs/UPGRADING.md), with the migration guides in
  `docs/upgrading/`.
- Contributor references (asset inventories, reference captures, the
  Windows 98 evidence, dependency overrides, the parity tooling) are listed
  in [`docs/README.md`](docs/README.md), with every other doc.

Where a new fact belongs is
[`AGENTS.md`, "Where new knowledge goes"](AGENTS.md#where-new-knowledge-goes).

## Style Guidelines
* Follow the existing code style and naming conventions used in the repository.
* Write clear, concise commit messages in the imperative mood (e.g., "Add user authentication" rather than "Added user authentication").
* Update the `README.md` or relevant documentation if you change public APIs or user-facing behavior.

## License
By contributing to Classicy, you agree that your contributions will be licensed under the same [license, The Unlicense](LICENSE) that covers the project.
