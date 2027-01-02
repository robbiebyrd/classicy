# AGENTS.md

The guide for coding agents and contributors working in this repository.
Read it first; it points to everything else. (Claude Code reads it through
`CLAUDE.md`.)

## What this repo is

Classicy is a React/TypeScript UI framework that draws the classic desktops:
Mac OS 8 (Platinum), System 7 and Windows 98. The framework holds the
desktop, windows, menus, controls, apps, file system and saved state; each
look is an Appearance Package a host imports once at its entry. With no
package registered the core draws only a stop screen.

It is a pnpm workspace of six packages, all released at one version:

| Package | Path | What it is |
|---|---|---|
| `@classicy/classicy` | `/` (`src/`) | The framework. It registers no look of its own |
| `@classicy/appearance-platinum` | `packages/appearance/platinum` | Mac OS 8's Platinum look ([guide](packages/appearance/platinum/AGENTS.md)) |
| `@classicy/appearance-system7` | `packages/appearance/system7` | System 7.5, black and white and color ([guide](packages/appearance/system7/AGENTS.md)) |
| `@classicy/appearance-windows98` | `packages/appearance/windows98` | Windows 95/98 and its shell ([guide](packages/appearance/windows98/AGENTS.md)) |
| `create-classicy` | `packages/create-classicy` | The `npm create classicy` scaffolder ([guide](packages/create-classicy/AGENTS.md)) |
| `@classicy/kaleidoscope-converter` | `packages/kaleidoscope-converter` | A command that converts a Kaleidoscope scheme into an Appearance Package ([guide](packages/kaleidoscope-converter/AGENTS.md)) |

`example/` is a Vite app that consumes the workspace packages; `storybook/`
is the component showcase. The full overview, with how the workspace wires
each package into tests, Storybook and the example, is
[`docs/architecture/overview.md`](docs/architecture/overview.md).

## Commands

```bash
pnpm install              # Install dependencies (root + example workspace)
pnpm build:source         # TypeScript + Vite build only (fastest iteration)
pnpm build                # Full build (audio sprites + source)
pnpm build:audio          # Generate audio sprites from packages/appearance/platinum/src/assets/sounds/, then System 7's, then Windows 98's
pnpm build:watch          # Watch mode: rebuilds source + audio on file changes
pnpm --filter @classicy/appearance-platinum exec vitest run   # Platinum package tests only
pnpm --filter @classicy/appearance-platinum build             # Platinum's vite build + its verify:dist (build the core first: it needs the core's declarations)
pnpm --filter @classicy/appearance-system7 exec vitest run    # System 7 package tests only
pnpm --filter @classicy/appearance-system7 build              # System 7's vite build + its verify:dist (core first, likewise)
pnpm --filter @classicy/appearance-windows98 exec vitest run  # Windows 98 package tests only
pnpm --filter @classicy/appearance-windows98 build            # Windows 98's vite build + its verify:dist (core first, likewise)
pnpm lint                 # Run Biome (`biome check .`), the only linter; lint:fix writes changes
pnpm storybook:typecheck  # Type-check the stories under storybook/tsconfig.json (strict)
pnpm preview              # Full build → run example app
pnpm storybook            # Run the component showcase (Storybook) dev server
pnpm build:storybook      # Build static Storybook to storybook/storybook-static/
pnpm parity:shoot / parity:app / parity:compare   # Visual parity (AE) checks: bin/parity/README.md
pnpm --filter create-classicy exec vitest run   # create-classicy's tests only
pnpm --filter create-classicy check:template    # scaffold, install from npm and build each template
pnpm --filter @classicy/kaleidoscope-converter run test       # the converter's tests only (its two vitest projects)
pnpm --filter @classicy/kaleidoscope-converter build          # its tsc build + its check of dist (needs no other package built)
pnpm --filter @classicy/kaleidoscope-converter check:pixels   # by hand: a converted package in a browser, pixel for pixel (build:source first)
pnpm --filter @classicy/kaleidoscope-converter check:schemes  # by hand: convert Scriptoscope's 18 example schemes (network)
pnpm --filter @classicy/kaleidoscope-converter check:host     # by hand: a new Vite host builds with a converted package (network; build:source first)
pnpm sync:versions        # Set every packages/appearance/*/package.json, create-classicy's and the converter's to the root's version (after merging a main that bumped it; --check only reports)
```

CI runs five checks on every pull request and push to `main`; run them
before pushing:

```bash
pnpm lint
pnpm exec tsc --noEmit -p .
pnpm storybook:typecheck
pnpm test                 # vitest does not type-check: tsc above does
pnpm build:source && pnpm --filter classicy-example build
```

## Hard rules

Each is one line here; the link holds the full text and its reasons.

- No bare `Npx` literal and no literal color in SCSS: read a theme knob or a
  `--color-*` token ([theming](docs/architecture/theming.md)).
- No `!important` in any SCSS; a state rule follows the base rule it
  overrides
  ([cascade](docs/architecture/theming.md#vocabulary-and-cascade)).
- Never hand-edit generated files: the barrel `index.ts` files (barrelsby,
  [build](docs/architecture/build.md)) and the vocabulary
  (`node bin/generate-vocabulary.ts`,
  [vocabulary](docs/architecture/theming.md#vocabulary-and-cascade)).
- Classicy styles are `.scss` under `src/` (or a package's `src/`), never a
  plain `.css`, and never with a CSS `@import`
  ([build](docs/architecture/build.md)).
- Library code logs through `classicyLog`, never `console.*`
  ([logging](docs/architecture/state-and-events.md#logging--diagnostics)).
- Read assets at render (`useClassicyAsset`), never captured at module scope
  ([theming](docs/architecture/theming.md)).
- Untrusted actions clear the guarded floor and the allowlist in the kernel;
  a handler forwards the trust it was given
  ([trust](docs/architecture/state-and-events.md#untrusted-action-allowlist)).
- Keyboard equivalents use Control (⌃) or Option (⌥), never Command: the
  browser keeps ⌘ ([trash](docs/architecture/finder-and-files.md#trash)).
- An Appearance Package's layout flag, absent, keeps Mac OS 8's behavior, so
  Platinum and System 7 never change when Windows 98 gains one
  ([Windows shell](docs/architecture/windows-shell.md)).
- American English in code, comments and docs: color, behavior, gray.
- Docs name an operating system or a package for a control or behavior only
  when it is exclusive to that package; elsewhere they describe the feature
  and give a package's name for it as an example.

## Where things live

| Topic | File |
|---|---|
| Overview, workspace, commands | [`docs/architecture/overview.md`](docs/architecture/overview.md) |
| Store, reducer, events, persistence, trust, logging, analytics | [`docs/architecture/state-and-events.md`](docs/architecture/state-and-events.md) |
| Writing an app, manifests, icons, Recent Items | [`docs/architecture/apps.md`](docs/architecture/apps.md) |
| Window order, focus, drags, the desktop's box, zoom rectangles | [`docs/architecture/windows.md`](docs/architecture/windows.md) |
| Menus, keyboard equivalents, access keys, contextual menus | [`docs/architecture/menus-and-keyboard.md`](docs/architecture/menus-and-keyboard.md) |
| Balloon Help, forms, split views, scroll bars | [`docs/architecture/controls.md`](docs/architecture/controls.md) |
| Screen saver, Control Strip, notifications, Application Switcher, desktop selection | [`docs/architecture/desktop-and-shell.md`](docs/architecture/desktop-and-shell.md) |
| The Windows 95/98 shell and its layout flags | [`docs/architecture/windows-shell.md`](docs/architecture/windows-shell.md) |
| File system, Finder, Find File, drag and drop, Trash | [`docs/architecture/finder-and-files.md`](docs/architecture/finder-and-files.md) |
| File system and desktop state sync adapters | [`docs/architecture/sync-adapters.md`](docs/architecture/sync-adapters.md) |
| Themes, Appearance Packages, knobs, assets, vocabulary, cascade | [`docs/architecture/theming.md`](docs/architecture/theming.md) |
| Builds, dist checks, published files, toolchain | [`docs/architecture/build.md`](docs/architecture/build.md) |
| Where each former `CLAUDE.md` section went | [`docs/architecture/README.md`](docs/architecture/README.md#section-map) |
| Public API, by § (installation §1, store §2, apps §3, components §4, assets §5, untrusted actions §6, file system §7, theming §8, analytics §9, sound §10, extension seams §11, clock §12, URLs §13, gotchas §14, parity §15) | [`docs/AGENT-REFERENCE.md`](docs/AGENT-REFERENCE.md) |
| Building an app, step by step | [`docs/BUILDING-APPS.md`](docs/BUILDING-APPS.md) |
| Hosting: bundlers, CSP, server rendering | [`docs/HOSTING.md`](docs/HOSTING.md) |
| Writing an Appearance Package | [`docs/APPEARANCE-PACKAGES.md`](docs/APPEARANCE-PACKAGES.md) |
| Upgrading and release notes | [`docs/UPGRADING.md`](docs/UPGRADING.md) |
| Every doc, grouped | [`docs/README.md`](docs/README.md) |
| Scripts, checks and build plugins | [`bin/README.md`](bin/README.md) |
| Storybook | [`storybook/README.md`](storybook/README.md) |
| A map of `src/` | [`src/README.md`](src/README.md) |

Plans and stories (`docs/plans/`, `docs/stories/`) are managed by the
mind-palace tools, not edited as files.

## Where new knowledge goes

- Public behavior a host or app author relies on → `docs/reference/`, and
  `BUILDING-APPS.md` if it changes how an app is written.
- How the internals work, invariants, design rulings → the topic file in
  `docs/architecture/`.
- A rule every change must follow → one line in `AGENTS.md`'s Hard rules,
  linking to its full text.
- Package-specific → that package's `AGENTS.md` or README.
- A release's changes → its release notes, linked from `UPGRADING.md`.
- A citation of a reference part is `§N, "Name"`, the name as its heading
  or bold lead has it; a name cited for the first time gets a row in
  `AGENT-REFERENCE.md`'s Named parts (the docs guard checks both).

## Path aliases

- `@/` → `./src/`
- `@img/` → `./assets/img/`
