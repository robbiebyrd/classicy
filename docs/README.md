# Classicy's documentation

Every doc in the repository, grouped by who reads it. Contributors and
coding agents start at the root [`AGENTS.md`](../AGENTS.md).

## Using Classicy

- [`BUILDING-APPS.md`](BUILDING-APPS.md): writing an app, step by step.
- [`HOSTING.md`](HOSTING.md): putting Classicy in a host app: bundlers, a
  strict Content Security Policy, server rendering, first-visit state.
- [`APPEARANCE-PACKAGES.md`](APPEARANCE-PACKAGES.md): what an Appearance
  Package is, how to convert a Kaleidoscope scheme into one, and how to write
  one.
- The packages' own READMEs:
  [Platinum](../packages/appearance/platinum/README.md),
  [System 7](../packages/appearance/system7/README.md),
  [Windows 98](../packages/appearance/windows98/README.md),
  [create-classicy](../packages/create-classicy/README.md),
  [the Kaleidoscope scheme converter](../packages/kaleidoscope-converter/README.md).

## Reference

- [`AGENT-REFERENCE.md`](AGENT-REFERENCE.md): the public API, the index of
  [`reference/`](AGENT-REFERENCE.md#sections), one file per §. It ships in
  the npm package, so a host's coding agent reads it in `node_modules`.

## Upgrading and release notes

- [`UPGRADING.md`](UPGRADING.md): the changelog: every release with notes,
  oldest first, and the order to read them in.
- [`upgrading/`](UPGRADING.md#migration-guides): the 3.0 migration guides.
- The release notes: [4.8](RELEASE-NOTES-4.8.md),
  [4.0](RELEASE-NOTES-4.0.md),
  [3.9](RELEASE-NOTES-3.9.md), [3.8](RELEASE-NOTES-3.8.md),
  [3.7](RELEASE-NOTES-3.7.md), [3.5](RELEASE-NOTES-3.5.md),
  [3.1](RELEASE-NOTES-3.1.md) and
  [3.0](RELEASE-NOTES-APPEARANCE-PACKAGES.md).

## Architecture (contributors)

- [`architecture/`](architecture/README.md): how Classicy works inside, one
  file per topic, with a map of where each former `CLAUDE.md` section went.

## Contributor references

- [`DEPENDENCY-OVERRIDES.md`](DEPENDENCY-OVERRIDES.md): why each
  `pnpm.overrides` entry exists and when it can go.
- [`system7-asset-inventory.md`](system7-asset-inventory.md) and
  [`system7-reference-screenshots.md`](system7-reference-screenshots.md):
  where System 7's art and its reference captures come from.
- System 7's [`EVIDENCE.md`](../packages/appearance/system7/EVIDENCE.md)
  (the values the package draws, with their sources) and its
  [`resources/README.md`](../packages/appearance/system7/resources/README.md)
  (the System 7.5 reference captures).
- [`windows98-asset-inventory.md`](windows98-asset-inventory.md): every
  Windows 98 asset key and the CD file it was read from.
- Windows 98's [`EVIDENCE.md`](../packages/appearance/windows98/EVIDENCE.md)
  (the values the package draws, with their sources) and its
  [`resources/README.md`](../packages/appearance/windows98/resources/README.md)
  (the reference captures and guidelines).
- Platinum's [`EVIDENCE.md`](../packages/appearance/platinum/EVIDENCE.md)
  (the values the package draws, with their sources) and its
  [`resources/README.md`](../packages/appearance/platinum/resources/README.md)
  (the Mac OS 8.1 and 8.5 reference captures).
- [`plans/hig-audit.md`](plans/hig-audit.md) and
  [`plans/windows-guidelines-audit.md`](plans/windows-guidelines-audit.md):
  the audits against Apple's and Microsoft's guidelines.
- [`../bin/README.md`](../bin/README.md): the scripts, checks and build
  plugins, and [`../bin/parity/README.md`](../bin/parity/README.md), the
  visual parity tools.
- [`../storybook/README.md`](../storybook/README.md): the Storybook.

## Project records

- `plans/`: design and implementation plans, numbered, managed with the
  mind-palace tools (not edited as files).
- `stories/`: the work items (bugs, features, chores), managed the same way.
- `superpowers/`: design specs written while brainstorming a plan.
