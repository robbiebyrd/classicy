# bin/

The repository's scripts: the checks lint and CI run, the browser checks run
by hand, the build plugins the Vite configs load, and the generators. Each
script's header comment says the rest; its tests sit beside it
(`*.test.ts`) and run in `pnpm test`.

## Checks run by lint, the build or CI

- `check-pixel-literals.ts`: no bare `Npx` and no unlisted multiplier in
  SCSS (`pnpm lint`; `--list-multipliers` prints the allowed sites, kept in
  `multiplier-allowlist.json`).
- `classicyLiteralColorSweep.ts`: no literal color in SCSS (run by a test).
- `check-dist-imports.mjs`: the core's dist check (`verify:dist`, after
  `build:source`), its invariants written out in the file.
- `check-host-types.ts`: packs the packages and type-checks and runs a host
  against them (`verify:host-types`).
- `check-storybook-art.mjs`: package art in a Storybook build is its source,
  byte for byte (`build:storybook`).
- `generate-vocabulary.ts`: writes `ClassicyVocabulary.ts` and
  `_vocabulary.scss` from `ClassicyVocabulary.json` (`generate-barrels`;
  CI runs `--check`).
- `syncPackageVersions.ts`: `pnpm sync:versions`, every package at the
  root's version.

## Browser checks (by hand, Playwright)

Each serves or reads a Storybook (or the example) and fails on what jsdom
cannot show:

- `check-app-switcher-palette.ts --port <n> [--browser chromium|firefox] [storyId]`
- `check-control-panel-geometry.ts --port <n> [--package platinum|system7]`
- `check-dialog-rings.ts --port <n> [--browser chromium|firefox|both] [--scale 1|2|both]`
- `check-find-files-geometry.ts --url <url> [--browser chromium|firefox]`
- `check-list-geometry.ts --port <n> [--package platinum|system7]`
- `check-list-view-marquee.ts --port <n> [--browser chromium|firefox] [storyId]`
- `check-menus-on-desktop.ts --port <n> [--browser chromium|firefox] [--embed WxH+L+T] [storyId ...]`
- `check-webp-in-browsers.ts --browser chromium|firefox [--out-dir DIR] [path-prefix ...]`
- `check-window-caps.ts --port <n> [--browser chromium|firefox]`
- `parity/`: the visual parity tools (`pnpm parity:shoot`, `parity:app`,
  `parity:compare`); see [`parity/README.md`](parity/README.md).

## Build plugins and dist helpers (`classicy*.ts`)

Loaded by the packages' `vite.config.ts`, Storybook's `main.ts`, the
example's dev server or the dist checks:

- Styles: `classicyCssLayerPlugin.ts` (cascade layers),
  `classicyStyleInjector.ts` (styles inside the JS),
  `classicyPackageStylesheets.ts` and `classicyFontStylesheet.ts` (static
  stylesheets for strict-CSP hosts), `classicyBaseCss.ts`,
  `classicyPackageCss.ts`, `classicyCssCascade.ts`, `classicyCssFloor.ts`,
  `classicyScssSource.ts` (the SCSS gates' shared roots).
- Assets: `classicyNoInlineAssets.ts`, `classicyImageTools.ts`,
  `classicyDeflateAsset.ts`, `classicyDistAssets.ts`, `classicyWebp.ts` (the
  deterministic WebP converter).
- Bundles and declarations: `classicyUmdCommonJs.ts`,
  `classicyUmdNodeUrl.ts`, `classicyUseClient.ts`, `classicyNodeEntry.ts`,
  `classicyDeferredModule.ts`, `classicySourceMapText.ts`,
  `classicyDeclarationSpecifiers.ts`, `classicyCommonJsDeclarations.ts`,
  `classicyDistTypes.ts`, `classicyDistJsx.ts`, `classicyDistCharset.ts`,
  `classicyBundleSpecifiers.ts`, `classicyRegExpEscape.ts`.
- Server import checks: `classicyNodeImport.ts`,
  `classicyNodeImportChild.mjs`, `classicyNodeImportFixture.ts`.
- `classicyStorybookArt.ts`: the art check behind `check-storybook-art.mjs`.
- `classicyVitestProgress.ts`: CI's Vitest progress reporter.

## Tooling and one-offs

- `make_audio_sprites.sh`: the audio sprites (`pnpm build:audio`).
- `ffmpeg-deps.sh`: installs ffmpeg's build libraries for mise
  (`--check` only reports).
- `convert-images-to-webp.ts`: the one-time PNG and JPG to WebP conversion.
- `run-with-fd-limit.sh`: runs a script under a raised open-file limit.
- `git-clear-stale-lock.sh`: removes a stale, empty `index.lock`, and only
  that.
- `npm-bootstrap-trusted-publishing.sh`: creates new packages on npm so
  `push.yml` can publish them.

More on the builds and checks:
[`docs/architecture/build.md`](../docs/architecture/build.md).
