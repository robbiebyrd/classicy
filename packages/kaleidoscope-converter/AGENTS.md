# AGENTS.md: @classicy/kaleidoscope-converter

A Node command that converts one Kaleidoscope scheme into one Appearance
Package. Read the root [`AGENTS.md`](../../AGENTS.md) first; this file adds
what is particular to the converter. What it does for a user, its options and
its report are in [`README.md`](README.md).

## Commands

```bash
pnpm --filter @classicy/kaleidoscope-converter exec vitest run    # its tests (a Node vitest project)
pnpm --filter @classicy/kaleidoscope-converter exec vitest run --config vitest.registration.config.ts   # registers a converted package in the core (a jsdom project)
pnpm --filter @classicy/kaleidoscope-converter build              # tsc, dist/inherited.css, then scripts/verifyDist.ts (needs no other package built)

# From the package's directory: the command from source.
node scripts/buildInherited.ts src/inherited.css   # once: the command reads it (the tests write it too)
node scripts/convert.ts <file> [options]
# Likewise: the checks that are run by hand and not in CI. All but
# check:schemes read built packages: run `pnpm build:source` at the root first.
pnpm check:pixels     # a browser's drawing against Scriptoscope's and the models' (--scheme, --part, --browser, --keep; --boxes: only the control boxes, and the windows that lack one; --arrows: only the small scroll arrows, which no grow box may cover)
node scripts/findLeaks.ts   # what Platinum still paints on a converted part (--scheme, --part)
pnpm check:schemes    # converts Scriptoscope's 18 example schemes (network; --only <name>)
pnpm check:host       # a new Vite host builds with a converted package (network; --keep)
```

## The seven stages

`src/convert.ts` runs stages 2 to 6 on what stage 1 read; `src/cli.ts` runs
them all.

| Stage | Where | What it does |
|---|---|---|
| 1 Read | `src/read.ts`, `src/binHex.ts`, `src/fork.ts` | Bytes to a `SchemeSource`, through the decoder in `vendor/` or, for BinHex, our own |
| 2 Plan | `src/parts.ts`, `src/parts/` | The part table, matched against the scheme |
| 3 Sample | `src/sample.ts` (windows), each `src/parts/*.ts` | What Scriptoscope draws, at several sizes, in the scheme's own colors (`src/screenColors.ts`) |
| 4 Fit | `src/models/{frame,slice,strip,face}.ts` | A model of the part |
| 5 Check | `src/check.ts`, `src/models/{drawFrame,fills}.ts` | The model drawn at a size it was not fitted with, compared with Scriptoscope |
| 6 Emit | `src/emit/`, `src/parts/{theme,icons}.ts`, `src/report.ts` | The sheet, theme, icons, report and package files |
| 7 Write | `src/write.ts` | A new directory, renamed into place when it is whole, and the list of files that `--force` checks |

## Rules

- **The part table** is `WINDOW_ROWS` (`src/parts.ts`) and the `ElementRow`
  lists of `src/parts/*.ts`. A row names its forms by Kaleidoscope's resource
  id, never by label: labels differ from scheme to scheme. To add one, put it
  in its file's list, convert it there, and draw its states in
  `scripts/host/main.tsx` for `check:pixels`. A new file joins `PARTS`
  (`src/parts/index.ts`), which sets the report's order.
- **Five parts are drawn on request** (small bars in utility windows too): `window.utility-side`
  (`windows.ts`) and `window.popup` (`popupWindow.ts`), rows of `src/parts.ts`,
  `scroll-bar.small` and `scroll-bar.double` (`scrollBars.ts`), and
  `window.zoom-alternate` (`zoomBoxes.ts`). A converted package offers the
  arrow layouts `single` and `double`. The Reference scheme has neither window:
  they are tested on synthetic samples and checked on `1138`. More:
  [theming](../../docs/architecture/theming.md#a-converted-packages-optional-parts).
- **The three sub-layers** of the written sheet, lowest first: `inherited`
  (Platinum's rules, from `src/inherited.scss`), `reset` and `scheme`. A reset
  only takes away what Platinum paints on a part the scheme draws; the leak
  finder lists what it misses. A size belongs in neither unless the scheme
  sets it, since it would replace every size rule of the core's and Platinum's.
  Why: [theming](../../docs/architecture/theming.md#a-converted-packages-sub-layers).
- **A model draws what the page draws**, by the browser's rules and not
  Scriptoscope's; the fills page of `check:pixels` proves it. Change
  `src/models/fills.ts` and the CSS it writes together.
- A selector with `:has()` is a rule of its own (`rule` refuses a list):
  Firefox before 121 drops the whole rule. No `!important`, ASCII only.
- **Icons** go by `ICON_TABLE` (`src/parts/icons.ts`): Mac OS's ids, the
  preferred first, and their paths in the core's icon tree. To add a kind,
  declare it in the core first (`ClassicyIcons.ts`), with its picture from Mac
  OS 8.5's own files (`packages/appearance/platinum/bin/systemIcons85.ts`),
  never from a scheme. An id with no row gets the package's own key.
- **Pins that change together.** `SCRIPTOSCOPE_VERSION` (`src/version.ts`)
  with the exact dependency. Scriptoscope's commit with the digests in
  `test/thirdParty.test.ts` and `scripts/schemes.lock.json`, and wherever else
  the commit is written (`git grep` it). Run `check:pixels` after either.
- `vendor/` and the fixture (`test/fixtures/`) are never edited or formatted.
- Commit no scheme, cut art or converted package: they are their authors'. Only
  `example/`'s macSolaris is: freeware, beside its readme. Downloads: `.work/`.
- Modules under `src/` write through `CliIo`, never `console.*`. The
  TypeScript is erasable, with `.ts` imports: Node runs it directly.
