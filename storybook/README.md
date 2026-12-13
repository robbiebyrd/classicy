# storybook/

The component showcase: every component, app and package scene as a story,
published at [demo.classicy.ing/storybook](https://demo.classicy.ing/storybook/).
It is where a person meets each component, so its pages are written for
that reader.

This folder is the workspace package `classicy-storybook`. It holds
Storybook's configuration and its Welcome page. The stories themselves sit
beside the components they show (`src/**/*.stories.tsx`, and each Appearance
Package's).

## Writing a story

Every Docs page opens with a description of the component, and every story
has one of its own. The docs test
(`src/Appearance/ClassicyDocsStructure.repo.test.ts`) fails without them.

- **The component's description** is a JSDoc comment above `const meta`.
  It says what the component is in the desktop's terms, when you would use
  it, and how the packages draw it where they differ. Storybook shows it in
  place of the component's own source comment, which stays written for
  maintainers.
  Where the meta has `parameters`, write them as an object literal with a
  `docs` literal inside, as in
  `parameters: { ...desktopParameters, docs: { ...desktopParameters.docs } }`.
  Storybook writes the comment into `parameters.docs.description`, and a
  `parameters` or `docs` that is a reference is replaced, not merged: the
  story then loses its desktop (`src/__tests__/StoryMetaParameters.repo.test.ts`
  fails for it).
- **A story's description** is a JSDoc comment above its `export const`. It
  says what the story shows, starting with what the person sees.
- Both follow the docs' wording rules: plain sentences, no em dash, and an
  operating system or a package named only for what is its alone.

## Running it

Three commands, all run from the repository's root:

```bash
pnpm storybook            # the dev server, port 6006
pnpm build:storybook      # a static build in storybook/storybook-static/, then its art check
pnpm storybook:typecheck  # the stories and .storybook/ under the strict storybook/tsconfig.json
```

## Toolbars

Storybook's toolbar has two menus of Classicy's, which choose what every
story is drawn with:

- **Package**: the Appearance Package a story draws: Platinum, System 7 or
  Windows 98. The last two are imported only once chosen
  (`.storybook/StorybookPackages.ts`). A story's own
  `parameters.classicy.appearancePackage` wins.
- **Theme**: the registered packages' presets, then each unregistered
  switchable package's from its JSON.

## `parameters.classicy`

A story asks for its surroundings with these parameters, read by the
decorator (`.storybook/ClassicyDecorators.tsx`). A story that sets none is
drawn alone, with no desktop around it:

- `desktop`: draw the story on a full desktop.
- `controlStrip`: `false` leaves the Control Strip out of a desktop story.
- `appearancePackage`: the story's own package id.
- `persistence`: keep the desktop state across a reload, as a host does
  (`.storybook/StorybookSavedDesktop.ts`); every other story saves nothing.
- `userName`: the desktop's `userName` (Windows 98's Log Off).
- `uiScale`: the whole-interface scale, seeded into the story's state.

## Test packages and helpers (`.storybook/`)

Besides Storybook's own configuration, `.storybook/` holds three small
Appearance Packages that exist only to prove something about the framework,
and the helpers the package stories share:

- `MirroredPackage.ts`, `mirrored.scss`, `mirrored.ts`: the `mirrored`
  package, Platinum with its parts rearranged, the proof that a package
  only reorders or hides; registered only by the `Mirrored` stories.
- `RenamedPackage.ts`, `renamed.ts`: the `renamed` package, the proof of
  app display overrides (`RenamedByPackage`).
- `ClassicyAppearanceProbe.tsx`: the `storybook-probe` package behind each
  component's `AppearanceHooks` story.
- `system7.ts` and `windows98.ts`: register those packages for their own
  stories; `windows98.ts` also holds the shell stories' scenes and play
  helpers.
- `preview.tsx`, `main.ts`, `manager.ts`: Storybook's own configuration.
