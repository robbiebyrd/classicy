# storybook/

The component showcase: every component, app and package scene as a story,
published at [demo.classicy.ing/storybook](https://demo.classicy.ing/storybook/).
It is the workspace package `classicy-storybook`; the stories themselves sit
beside the components they show (`src/**/*.stories.tsx`, and each Appearance
Package's).

## Running it

```bash
pnpm storybook            # the dev server, port 6006
pnpm build:storybook      # a static build in storybook/storybook-static/, then its art check
pnpm storybook:typecheck  # the stories and .storybook/ under the strict storybook/tsconfig.json
```

## Toolbars

- **Package**: the Appearance Package a story draws (Platinum, System 7,
  Windows 98; the last two imported only once chosen,
  `.storybook/StorybookPackages.ts`). A story's own
  `parameters.classicy.appearancePackage` wins.
- **Theme**: the registered packages' presets, then each unregistered
  switchable package's from its JSON.

## `parameters.classicy`

Read by the decorator (`.storybook/ClassicyDecorators.tsx`):

- `desktop`: draw the story on a full desktop.
- `controlStrip`: `false` leaves the Control Strip out of a desktop story.
- `appearancePackage`: the story's own package id.
- `persistence`: keep the desktop state across a reload, as a host does
  (`.storybook/StorybookSavedDesktop.ts`); every other story saves nothing.
- `userName`: the desktop's `userName` (Windows 98's Log Off).
- `uiScale`: the whole-interface scale, seeded into the story's state.

## Test packages and helpers (`.storybook/`)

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
