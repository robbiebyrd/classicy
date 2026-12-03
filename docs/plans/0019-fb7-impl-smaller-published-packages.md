---
id: 0019-fb7
title: 'Smaller published packages: implementation'
type: impl
status: complete
priority: "3"
effort: L
created: "2026-11-23T04:45:09.052Z"
updated: "2026-11-23T23:03:23.902Z"
completed: "2026-11-23T23:03:23.902Z"
tags:
  - pr-345
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links:
  repo:
    local: ~/classicy
  specs:
    - docs/superpowers/specs/2026-11-18-package-size-design.md
progress:
  "0":
    status: complete
  "1":
    status: complete
  "1.1":
    status: complete
  "1.2":
    status: complete
  "2":
    status: complete
  "2.1":
    status: complete
  "3":
    status: complete
  "3.1":
    status: complete
  "3.2":
    status: complete
  "3.3":
    status: complete
  "4":
    status: complete
  "4.1":
    status: complete
  "4.2":
    status: complete
  "5":
    status: complete
  "5.1":
    status: complete
  "6":
    status: complete
  "6.1":
    status: complete
  "6.2":
    status: complete
  "6.3":
    status: complete
  "6.4":
    status: complete
  "6.5":
    status: complete
  "6.6":
    status: complete
  "7":
    status: complete
  "7.1":
    status: complete
  "7.2":
    status: complete
---

# Smaller published packages: implementation

## Summary

**Goal:** The three packages publish about 25.9 MB unpacked instead of 44.5 MB, with every pixel, sound, PDF host and saved desktop behaving as today.

**Problem:** Measured from the npm tarballs, the packages unpack to 44.5 MB. Most of it is third-party text in the source maps, mp3 and ac3 sprites no supported browser plays, the pdf.js worker inlined as 1.68 MB of base64 in both core bundles, declaration maps, and PNG/JPG art.

**Approach:** The design's five parts (approach B), each gated in every package's `verify:dist`: maps keep Classicy's own text only; the worker is embedded deflated and rebuilt into today's `data:` URI at runtime; sprites ship ogg and m4a only; no declaration maps; WebP images through a pinned WebAssembly libwebp. Plus the Trash icon fix the conversion exposes.

---

# Part 2 — Implementation

**Architecture:** Build-time Vite plugins in `bin/` (map text stripping, a deflate asset query) registered by the library builds and the dev pipelines; shared gate helpers in `bin/` imported by the three `verify:dist` scripts; a one-time converter in `bin/` that System 7's exporter reuses. Runtime changes are limited to the PDF worker source, the wallpaper index's basename lookup, Finder's Trash icon, and the asset globs.

**Tech Stack:** Vite 7.3.7 and Rollup 4.65 lib mode, vite-plugin-dts 4.5.4, vitest 5.0.5 (jsdom), fflate 0.8.3, @jsquash/webp 1.5.0 (libwebp WASM), pngjs, jpeg-js, Playwright (Chromium; Firefox 1555), audiosprite 0.7.2, bash.

## Constraints

- The spec is binding: `docs/superpowers/specs/2026-11-18-package-size-design.md` (on `feat/package-size`). The plan argues from it; conflicts resolve against it.
- Work in `~/classicy/.worktrees/package-size` on `feat/package-size`. Never switch, pull or edit the main checkout `~/classicy`.
- Browser floor: Chrome/Edge 120+, Safari 16.2+, Firefox 113+.
- Platinum renders pixel-identical (parity AE 0, `bin/parity/README.md`); System 7's parity values stay where they are.
- The committed `.ogg` and `.m4a` sprites and every sprite offset stay byte-identical; `build:audio` never re-encodes an unchanged pack.
- Wallpapers persist by their identity filename (`"azul_dark.png"`, `"default.jpg"`, `"desktop-gray.png"`): no identity name changes, `legacyDigests` unchanged, `platinum.json` and `system7.json` unchanged.
- Package assets ship as files byte-identical to their sources; System 7's seven masks and Platinum's halftone stay the only inlined images; the core's only WebP is `earth.webp`, inlined byte-identical.
- No published manifest gains a dependency: `fflate`, `@jsquash/webp`, `pngjs` and `jpeg-js` are root devDependencies. `fflate` is bundled into the core, as pdfjs-dist is. `@jsquash/webp` is pinned exactly (`1.5.0`) so the encoder's bytes never change under a lockfile refresh.
- Lossless WebP with `exact`. Photos (`default.jpg`, `earth.png`) go lossy only at 45 dB PSNR or more over white and over black, and only when smaller than their lossless encoding.
- Delete tracked files only with `git rm -- <exact listed paths>` (recoverable from history). Never `rm`, `git stash`, `git checkout -- <path>`, `git restore`, force-push or merge.
- Lint only touched paths: `pnpm exec biome check <paths>` (repo-wide drift otherwise), plus `node bin/check-pixel-literals.ts`.
- American English; `classicyLog` for diagnostics in library code; barrels are generated, so a new runtime module that must stay out of them is named `*.internal.ts`.
- Commits are `feat:`, `fix:`, `build:`, `test:` or `docs:`; the release is a minor; no commit message carries a major-bump keyword.
- CI's five checks (`pnpm lint`, `pnpm exec tsc --noEmit -p .`, `pnpm storybook:typecheck`, `pnpm test`, `pnpm build:source && pnpm --filter classicy-example build`) and `pnpm verify:host-types` pass before the branch is offered.

## Files

| File | Change | Responsibility |
|---|---|---|
| `bin/classicySourceMapText.ts` | create | Classify map sources, strip vendor and asset text, the gate helper, the map plugin |
| `bin/classicyDeflateAsset.ts` | create | The `?classicy-deflate` query plugin and the payload finder the gate uses |
| `src/SystemFolder/PDFViewer/ClassicyPdfWorkerSource.internal.ts` | create | Inflate the embedded worker into today's `data:` URI, once |
| `src/SystemFolder/PDFViewer/PDFViewerDocument.tsx` | modify | Load the worker source in the lazy chunk beside pdf.js |
| `bin/make_audio_sprites.sh` | modify | ogg and m4a by default, locale-independent stamps, a restamp mode |
| `src/SystemFolder/SystemResources/File/ClassicyTrash.ts` | modify | Heal a stale stored Trash `_icon` |
| `src/SystemFolder/Finder/Finder.tsx` | modify | The Trash window's icon is the active package's art |
| `bin/classicyWebp.ts` | create | Deterministic decode, encode, compare (libwebp WASM) |
| `bin/convert-images-to-webp.ts` | create | The one-time conversion with its rules |
| `bin/check-webp-in-browsers.ts` | create | Compare each WebP with its original as Chromium and Firefox draw them |
| `src/Appearance/ClassicyWallpaperIndex.ts` | modify | Map a wallpaper's emitted file basename back to its identity |
| `bin/check-dist-imports.mjs` | modify | Core invariants 8 (no declaration maps), 16 (maps), 17 (worker), 18 (Earth) |
| `packages/appearance/platinum/bin/verify-dist.mjs` | modify | Maps, declaration maps, two sprites, WebP kinds |
| `packages/appearance/system7/bin/verify-dist.mjs` | modify | Maps, declaration maps, two sprites, WebP kinds and masks |
| `packages/appearance/system7/bin/export-assets.mjs` | modify | The exporter writes WebP through the shared converter |

## Phase 0: Setup and baseline

- [ ] Run `pnpm install` in the worktree, which has no `node_modules` yet. Confirm `node_modules/.bin/audiosprite` exists and pdfjs-dist resolves to 6.2.108.
- [ ] On the untouched branch, `pnpm build:source` and `pnpm test --maxWorkers=3` pass. Any failure is this branch's to fix before Phase 1.
- [ ] Record the baseline in the plan's SDD workspace as `baseline.md`: `npm pack --dry-run --json` unpacked and tarball sizes for the root, `packages/appearance/platinum` and `packages/appearance/system7`; the sha256 of `platinum.{ogg,m4a}` and `system7.{ogg,m4a}`; and the `sprite` object of each sprite JSON.

## Phase 1: Source maps keep Classicy's own text

### 1.1: Map text helpers and plugin

**Files:**
- Create: `bin/classicySourceMapText.ts`
- Test: `bin/classicySourceMapText.test.ts`

**Depends on:** none

**Interfaces:**
- Produces: `classifyClassicyMapSource(source: string, content: string | null | undefined): "vendor" | "asset" | "own" | "other"`. **vendor:** the path, normalized, has a `node_modules/` segment (query ignored). **asset:** a query of `inline`, `url` or `no-inline`, an extension in `CLASSICY_MAP_ASSET_EXTENSIONS` (png jpg jpeg gif svg webp avif ico mp3 mp4 ogg m4a ac3 wav woff woff2 pdf), or content starting `export default "data:`. **own:** a `src/` segment outside `node_modules` (core `src/…`, `packages/appearance/<id>/src/…`, System 7's bundled `../platinum/src/screenSavers/…`). **other:** everything else, such as Rollup's `commonjsHelpers.js` virtual module. `stripClassicySourceMapText(map: ClassicyRawSourceMap): ClassicyRawSourceMap` returns a new map with vendor and asset `sourcesContent` set to `null`, own and other untouched, `sources`, `names` and `mappings` unchanged, and `x_google_ignoreList` the sorted, deduplicated union of its old entries and every vendor index. `findClassicySourceMapTextProblems(mapText: string, fileName: string): string[]` lists: vendor or asset text kept, own text null or missing, a vendor index missing from the ignore list, or unparsable JSON. `classicySourceMapTextPlugin(): Plugin` (name `classicy-source-map-text`, `enforce: "post"`): in `generateBundle`, rewrites the `source` (string or Uint8Array) of every asset whose `fileName` ends `.js.map`, since Rollup emits maps as assets before that hook, so editing `chunk.map` changes nothing written.

- [ ] **Step 1: Write the failing tests** — Tests: "classifies node_modules paths as vendor" (`../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/core.js` and `../node_modules/.pnpm/pdfjs-dist@6.2.108/node_modules/pdfjs-dist/build/pdf.worker.min.mjs?classicy-deflate` give `vendor`); "classifies embedded assets" (`../assets/img/ui/earth.webp?inline` gives `asset`; `../src/a.ts` with content `export default "data:image/png;base64,AA"` gives `asset`); "classifies Classicy sources as own" (`../src/index.ts`, `../../platinum/src/screenSavers/Logo/x.ts`); "leaves virtual helpers alone" (a NUL-prefixed `commonjsHelpers.js` source gives `other`); "strips vendor and asset text and keeps the rest" (sources [own, vendor, asset, other], content ["a","b","c","d"] become ["a", null, null, "d"], `sources`, `names` and `mappings` deep-equal the input, ignore list [1]); "merges the ignore list" (old [3, 1], vendors at 1 and 5 give [1, 3, 5]); "reports each problem" (a clean map gives []; vendor text, own null, a missing ignore entry and bad JSON give one problem each, naming the file and the source); "the plugin rewrites .js.map assets only" (a fake bundle with `a.js.map`, `a.css.map` and chunk `a.js`: only `a.js.map` changes).
- [ ] **Step 2: Run them and see them fail** — Expected: they fail because the module does not exist yet. — `pnpm exec vitest run bin/classicySourceMapText.test.ts`
- [ ] **Step 3: Implement `bin/classicySourceMapText.ts`**
- [ ] **Step 4: Run them and see them pass** — `pnpm exec vitest run bin/classicySourceMapText.test.ts`
- [ ] **Step 5: Commit** — `git commit -m "build: helpers and a plugin that strip third-party text from source maps"`

**Validation:** `pnpm exec vitest run bin/classicySourceMapText.test.ts`

### 1.2: Register the plugin and gate every package's maps

**Files:**
- Modify: `vite.config.ts`
- Modify: `packages/appearance/platinum/vite.config.ts`
- Modify: `packages/appearance/system7/vite.config.ts`
- Modify: `bin/check-dist-imports.mjs`
- Modify: `packages/appearance/platinum/bin/verify-dist.mjs`
- Modify: `packages/appearance/system7/bin/verify-dist.mjs`
- Test: `bin/checkDistImports.test.ts`
- Test: `packages/appearance/platinum/bin/verify-dist.test.ts`
- Test: `packages/appearance/system7/bin/verify-dist.test.ts`

**Depends on:** 1.1

**Interfaces:**
- Consumes: `classicySourceMapTextPlugin()` and `findClassicySourceMapTextProblems()` from 1.1.
- Produces: Core invariant 16, "source maps carry Classicy's own text only", over every `dist/*.js.map`: a whole-dist check, skipped in named-file mode like invariants 5 and 8. Platinum's and System 7's invariant 10, the same check over their `dist/*.js.map`.

- [ ] **Step 1: Write the failing gate tests** — Core whole-dist cases: "invariant 16 fails on a map that keeps node_modules text" and "invariant 16 passes a map with own text and null vendor text". Each package: "invariant 10 fails on vendor text in appearance-<id>.es.js.map" and "invariant 10 fails on an own source with null text". Fixture maps change from `"{}"` to `{version: 3, sources: ["../src/index.ts"], sourcesContent: ["x"], names: [], mappings: ""}`.
- [ ] **Step 2: Run them and see them fail** — `pnpm exec vitest run bin/checkDistImports.test.ts && pnpm --filter @classicy/appearance-platinum exec vitest run bin/verify-dist.test.ts && pnpm --filter @classicy/appearance-system7 exec vitest run bin/verify-dist.test.ts`
- [ ] **Step 3: Register the plugin and add the invariants** — In each of the three library configs, register `classicySourceMapTextPlugin()` as the last plugin (after the core's `injectCssPlugin`). Do not register it in Storybook or the example. Add the invariants, with one line each in the scripts' header comments.
- [ ] **Step 4: Build, and check the maps** — All three `verify:dist` runs pass. Report each map's size against `baseline.md`. A pdf.js source in `classicy.es.js.map` has null text and is in `x_google_ignoreList`. — `pnpm build:source`
- [ ] **Step 5: Run the gate tests and see them pass** — `pnpm exec vitest run bin && pnpm --filter @classicy/appearance-platinum exec vitest run bin && pnpm --filter @classicy/appearance-system7 exec vitest run bin`
- [ ] **Step 6: Commit** — `git commit -m "build: source maps keep Classicy's own text only"`

**Validation:** `pnpm build:source`

## Phase 2: No declaration maps

### 2.1: Turn off declaration maps and gate them

**Files:**
- Modify: `vite.config.ts`
- Modify: `packages/appearance/platinum/vite.config.ts`
- Modify: `packages/appearance/system7/vite.config.ts`
- Modify: `bin/check-dist-imports.mjs`
- Modify: `packages/appearance/platinum/bin/verify-dist.mjs`
- Modify: `packages/appearance/system7/bin/verify-dist.mjs`
- Test: `bin/checkDistImports.test.ts`
- Test: `packages/appearance/platinum/bin/verify-dist.test.ts`
- Test: `packages/appearance/system7/bin/verify-dist.test.ts`

**Depends on:** none

**Interfaces:**
- Produces: Each `dts()` call passes `compilerOptions: { declarationMap: false }`. vite-plugin-dts merges `compilerOptions` over the tsconfig, so the root `tsconfig.json` keeps `declarationMap: true` for the editor. Core invariant 8 and the packages' invariant 7 fail on any `.d.ts.map` under `dist/types`.

- [ ] **Step 1: Write the failing tests** — "invariant 8 fails on a .d.ts.map in dist/types" (a core whole-dist case) and, in each package, "invariant 7 fails on a .d.ts.map in dist/types".
- [ ] **Step 2: Run them and see them fail** — `pnpm exec vitest run bin/checkDistImports.test.ts`
- [ ] **Step 3: Implement the option and the checks**
- [ ] **Step 4: Build and count** — Expected: 0. `verify:host-types` passes, since it runs at the end of `build:source`. — `pnpm build:source && find dist/types packages/appearance/*/dist/types -name '*.d.ts.map' | wc -l`
- [ ] **Step 5: Run the tests and see them pass** — `pnpm exec vitest run bin && pnpm --filter @classicy/appearance-platinum exec vitest run bin && pnpm --filter @classicy/appearance-system7 exec vitest run bin`
- [ ] **Step 6: Commit** — `git commit -m "build: ship no declaration maps"`

**Validation:** `pnpm build:source`

## Phase 3: The pdf.js worker, embedded compressed

### 3.1: Deflate asset query plugin

**Files:**
- Create: `bin/classicyDeflateAsset.ts`
- Modify: `vite.config.ts`
- Modify: `vitest.config.ts`
- Modify: `packages/appearance/platinum/vitest.config.ts`
- Modify: `packages/appearance/system7/vitest.config.ts`
- Modify: `storybook/.storybook/main.ts`
- Modify: `example/vite.config.ts`
- Modify: `src/custom.d.ts`
- Test: `bin/classicyDeflateAsset.test.ts`

**Depends on:** none

**Interfaces:**
- Produces: `CLASSICY_DEFLATE_QUERY = "?classicy-deflate"`. `CLASSICY_DEFLATE_MARK = "classicy-deflate:deflate-raw;base64,"`. `classicyDeflateAssetPlugin(): Plugin` (name `classicy-deflate-asset`, `enforce: "pre"`): its `resolveId` resolves the path before the query with `this.resolve(path, importer, { skipSelf: true })` and returns `<resolved>?classicy-deflate`; its `load` reads the file, runs `zlib.deflateRawSync(bytes, { level: 9 })`, calls `this.addWatchFile(path)`, and returns `{ code: "export default " + JSON.stringify(MARK + base64) + ";", map: { mappings: "" } }`. `classicyDeflatePayloads(code: string): Buffer[]` inflates (`zlib.inflateRawSync`) every MARK followed by at least 4 base64 characters. Ambient type in `src/custom.d.ts`: `declare module "*?classicy-deflate" { const deflated: string; export default deflated; }`.

- [ ] **Step 1: Write the failing tests** — "load() output inflates back to the file's bytes" (a temp file, plus the installed `pdfjs-dist/build/pdf.worker.min.mjs`); "the payload is the same on every run"; "resolveId keeps the query on the resolved path" (`this.resolve` stubbed); "classicyDeflatePayloads finds one payload and ignores the bare mark" (code holding the bare MARK constant and one MARK plus payload gives length 1, equal to the source bytes).
- [ ] **Step 2: Run them and see them fail** — `pnpm exec vitest run bin/classicyDeflateAsset.test.ts`
- [ ] **Step 3: Implement the plugin and register it everywhere `src/` is compiled** — The core library build, the root `vitest.config.ts`, both package vitest configs, Storybook's `viteFinal` (beside `classicyCssLayerPlugin()`), and the example's live-source dev server (beside `classicyCssLayerPlugin()`). Add the ambient type.
- [ ] **Step 4: Run them and see them pass** — `pnpm exec vitest run bin/classicyDeflateAsset.test.ts`
- [ ] **Step 5: Commit** — `git commit -m "build: a deflate query for embedding large text compressed"`

**Validation:** `pnpm exec vitest run bin/classicyDeflateAsset.test.ts`

### 3.2: The worker source at runtime

**Files:**
- Create: `src/SystemFolder/PDFViewer/ClassicyPdfWorkerSource.internal.ts`
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`
- Test: `src/SystemFolder/PDFViewer/ClassicyPdfWorkerSource.internal.test.ts`

**Depends on:** 3.1

**Interfaces:**
- Consumes: The `?classicy-deflate` default import (3.1); `CLASSICY_DEFLATE_MARK` (in the test only).
- Produces: `CLASSICY_PDF_WORKER_DEFLATE_MARK = "classicy-deflate:deflate-raw;base64,"`. `classicyPdfWorkerSrcFrom(deflated: string): string` strips the mark, inflates with fflate's `inflateSync` and returns `"data:text/javascript;base64," + base64`; a missing mark or a failed inflate logs `classicyLog("error", "PDFViewer", …)` and returns `""`. `classicyPdfWorkerSrc(): string` is the memoized `classicyPdfWorkerSrcFrom` of the default import of `"pdfjs-dist/build/pdf.worker.min.mjs?classicy-deflate"`. If the base64 is built in pieces, each piece must be a multiple of 3 bytes, or padding lands mid-string.

- [ ] **Step 1: Write the failing tests** — "builds the data: URI pdf.js received before": `classicyPdfWorkerSrc()` equals `"data:text/javascript;base64,"` plus the base64 of the installed worker file. "inflates once": a spy on fflate's `inflateSync` is called once across two calls. "its mark equals the build plugin's": `CLASSICY_PDF_WORKER_DEFLATE_MARK === CLASSICY_DEFLATE_MARK`. "returns '' and logs an error for a payload without the mark". "returns '' and logs an error for a corrupt payload" (MARK plus `"AAAA"`).
- [ ] **Step 2: Run them and see them fail** — `pnpm exec vitest run src/SystemFolder/PDFViewer/ClassicyPdfWorkerSource.internal.test.ts`
- [ ] **Step 3: Add fflate and implement the module** — The `.internal.ts` name keeps the module out of the barrels. — `pnpm add -D fflate@^0.8.3`
- [ ] **Step 4: Run them and see them pass** — `pnpm exec vitest run src/SystemFolder/PDFViewer/ClassicyPdfWorkerSource.internal.test.ts`
- [ ] **Step 5: Commit** — `git commit -m "feat(pdf): rebuild the pdf.js worker from a compressed copy"`

**Validation:** `pnpm exec vitest run src/SystemFolder/PDFViewer`

### 3.3: Load the worker in the lazy chunk; gate it

**Files:**
- Modify: `src/SystemFolder/PDFViewer/PDFViewerDocument.tsx`
- Modify: `vite.config.ts`
- Modify: `storybook/.storybook/main.ts`
- Modify: `bin/check-dist-imports.mjs`
- Test: `src/SystemFolder/PDFViewer/PDFViewerDocument.test.tsx`
- Test: `src/Appearance/vocabulary/ClassicyPassthrough.more.test.tsx`
- Test: `bin/checkDistImports.test.ts`

**Depends on:** 3.2

**Interfaces:**
- Consumes: `classicyPdfWorkerSrc()` (3.2); `classicyDeflatePayloads()` (3.1).
- Produces: `loadPdfjs()` runs `Promise.all([import("pdfjs-dist"), import("./ClassicyPdfWorkerSource.internal")])`, sets `GlobalWorkerOptions.workerSrc = classicyPdfWorkerSrc()` and resolves pdf.js. It is two lazy ES chunks, so no published declaration names pdfjs-dist. Core invariant 2's `MUST_BE_BUNDLED` gains `fflate`. `isExternal` never externalizes a `classicy-deflate` query. Core invariant 17 (whole-dist only): no `dist/*.js` holds `data:text/javascript`; `classicy.umd.js` carries exactly one deflated payload equal to the installed worker; the ES chunks other than `classicy.es.js` carry exactly one; `classicy.es.js` carries none.

- [ ] **Step 1: Write the failing tests** — In both test files, replace the `?url` mock with a mock of `@/SystemFolder/PDFViewer/ClassicyPdfWorkerSource.internal` (`classicyPdfWorkerSrc: () => "mock-worker-url"`). PDFViewerDocument: "sets the worker source before loading a document" (`GlobalWorkerOptions.workerSrc === "mock-worker-url"` once loaded) and "shows its load error when the worker source is empty" (mock returns `""`, `getDocument` rejects, and the viewer's existing load-error state shows). checkDistImports, whole-dist: "invariant 17 fails on a data:text/javascript URI", "fails when the deflated worker differs from the installed one", "fails when classicy.es.js carries it", "fails when classicy.umd.js lacks it", and "passes with one payload in the UMD bundle and one in an ES chunk".
- [ ] **Step 2: Run them and see them fail** — `pnpm exec vitest run src/SystemFolder/PDFViewer src/Appearance/vocabulary/ClassicyPassthrough.more.test.tsx bin/checkDistImports.test.ts`
- [ ] **Step 3: Implement** — Remove the `?url` import. Rewrite the worker comments in `vite.config.ts` (around :115-124) and `storybook/.storybook/main.ts` (:91-100) for the compressed embed. The reason pdfjs-dist stays bundled still stands. Add `classicy-deflate` to `isExternal`'s never-external queries, `fflate` to `MUST_BE_BUNDLED`, and invariant 17, finding the installed worker with `createRequire(import.meta.url).resolve("pdfjs-dist/build/pdf.worker.min.mjs")`.
- [ ] **Step 4: Build and measure** — Expected: 0 for every file. `dist/` holds `classicy.es.js`, `classicy.umd.js`, a `pdf-*.js` chunk and the worker source chunk. Report both entry bundles' sizes against `baseline.md` (about 1.18 MB smaller each). — `pnpm build:source && grep -c 'data:text/javascript' dist/*.js`
- [ ] **Step 5: Run the tests and see them pass** — `pnpm exec vitest run src/SystemFolder/PDFViewer src/Appearance/vocabulary bin`
- [ ] **Step 6: Commit** — `git commit -m "feat(pdf): embed the pdf.js worker compressed, in the lazy chunk"`

**Validation:** `pnpm build:source`

## Phase 4: Sounds in ogg and m4a

### 4.1: Locale-independent stamps and a restamp mode

**Files:**
- Modify: `bin/make_audio_sprites.sh`
- Test: `bin/makeAudioSprites.test.ts`

**Depends on:** none

**Interfaces:**
- Produces: The script runs `export LC_ALL=C` before any glob, so a stamp's line order no longer depends on the machine's locale. Today Platinum's committed stamp matches only `en_US.UTF-8`. With `CLASSICY_AUDIO_RESTAMP=1`, each pack whose listed outputs exist gets `<name>.sprites.sha256` rewritten from the current inputs, prints `audio: <name> restamped`, and audiosprite is never called. A pack missing a listed output fails, naming it.

- [ ] **Step 1: Write the failing tests** — "the stamp is the same under LANG=en_US.UTF-8 and LANG=C": fixture sources `TabClick.mp3`, `TabClickDown.mp3`, `TabClickUp.mp3`, run with the stand-in audiosprite under each locale, stamp files equal. "CLASSICY_AUDIO_RESTAMP=1 rewrites the stamp without calling audiosprite": the stand-in records 0 calls and the stamp equals a normal run's. "CLASSICY_AUDIO_RESTAMP=1 fails when a listed output is missing". "a restamped pack is up to date on the next run": the next run prints `is up to date` with 0 encodes.
- [ ] **Step 2: Run them and see them fail** — `pnpm exec vitest run bin/makeAudioSprites.test.ts`
- [ ] **Step 3: Implement in `bin/make_audio_sprites.sh`**
- [ ] **Step 4: Run them and see them pass** — `pnpm exec vitest run bin/makeAudioSprites.test.ts`
- [ ] **Step 5: Commit** — `git commit -m "build(audio): locale-independent sprite stamps and a restamp mode"`

**Validation:** `pnpm exec vitest run bin/makeAudioSprites.test.ts`

### 4.2: Drop mp3 and ac3

**Files:**
- Modify: `bin/make_audio_sprites.sh`
- Modify: `package.json`
- Modify: `packages/appearance/platinum/src/assets/sounds/platinum.ts`
- Modify: `packages/appearance/system7/src/assets/sounds/system7.ts`
- Modify: `packages/appearance/platinum/src/assets/sounds/platinum/platinum.json`
- Modify: `packages/appearance/system7/src/assets/sounds/system7/system7.json`
- Modify: `packages/appearance/platinum/src/assets/sounds/platinum/platinum.sprites.sha256`
- Modify: `packages/appearance/system7/src/assets/sounds/system7/system7.sprites.sha256`
- Modify: `packages/appearance/platinum/bin/verify-dist.mjs`
- Modify: `packages/appearance/system7/bin/verify-dist.mjs`
- Modify: `vitest.config.ts`
- Modify: `packages/appearance/platinum/vitest.config.ts`
- Modify: `packages/appearance/system7/vitest.config.ts`
- Modify: `packages/appearance/system7/vite.config.ts`
- Modify: `docs/AGENT-REFERENCE.md`
- Modify: `docs/system7-asset-inventory.md`
- Delete: `packages/appearance/platinum/src/assets/sounds/platinum/platinum.mp3`
- Delete: `packages/appearance/platinum/src/assets/sounds/platinum/platinum.ac3`
- Delete: `packages/appearance/system7/src/assets/sounds/system7/system7.mp3`
- Delete: `packages/appearance/system7/src/assets/sounds/system7/system7.ac3`
- Test: `bin/makeAudioSprites.test.ts`
- Test: `packages/appearance/platinum/src/assets/sounds/platinum.test.ts`
- Test: `packages/appearance/platinum/src/PlatinumOneRegistry.test.ts`
- Test: `packages/appearance/platinum/bin/verify-dist.test.ts`
- Test: `packages/appearance/system7/src/assets/sounds/system7.test.ts`
- Test: `packages/appearance/system7/src/System7OneRegistry.test.ts`
- Test: `packages/appearance/system7/src/System7BuildConfig.test.ts`
- Test: `packages/appearance/system7/bin/verify-dist.test.ts`
- Test: `src/Appearance/ClassicyCoreAssets.test.ts`
- Test: `src/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerProvider.platinumSprites.test.tsx`

**Depends on:** 4.1

**Interfaces:**
- Consumes: `CLASSICY_AUDIO_RESTAMP=1` (4.1).
- Produces: The script's default formats are `ogg,m4a` (line 9). `build:audio`'s second call passes `wav ogg,m4a ,`. The sound modules glob `{ogg,m4a}` and list two file names. Each sprite JSON's `src` is `["./<name>.ogg","./<name>.m4a"]`, tab-indented with a trailing newline. Each package's `verify:dist` expects two sprite files. `assetsInclude: ["**/*.ac3"]` goes from the four configs that hold it only for ac3. The source extension `mp3` (argument 3) and the generic asset lists stay.

- [ ] **Step 1: Update the tests to the two formats** — Use the agent-mapped lines. Highlights: `build:audio` equals the new string and the encode runs `-e ogg,m4a`. "has two src URLs" in both sound tests. `PlatinumOneRegistry.test.ts` counts `13 + 19 + 47 + 2 + 12 + 1 + 23`. `System7BuildConfig.test.ts` expects no `assetsInclude`. The Howl `src` equals the two files. Each `verify-dist.test.ts` fixture holds two sprites, plus a case "fails on a leftover <name>.mp3 in dist/assets". `ClassicyCoreAssets.test.ts` no longer lists the deleted files.
- [ ] **Step 2: Run them and see them fail** — `pnpm test --maxWorkers=3`
- [ ] **Step 3: Change the formats, the modules, the JSON and the checks; delete the four files** — `git rm -- packages/appearance/platinum/src/assets/sounds/platinum/platinum.mp3 packages/appearance/platinum/src/assets/sounds/platinum/platinum.ac3 packages/appearance/system7/src/assets/sounds/system7/system7.mp3 packages/appearance/system7/src/assets/sounds/system7/system7.ac3`
- [ ] **Step 4: Restamp, then confirm nothing re-encodes** — Expected: the first run prints `restamped` twice, the second `is up to date` twice. Then the sha256 of the four kept sprites and each JSON's `sprite` object equal `baseline.md`. — `CLASSICY_AUDIO_RESTAMP=1 pnpm build:audio && pnpm build:audio`
- [ ] **Step 5: Update the docs** — `docs/AGENT-REFERENCE.md` around :5802-5818 (the mp3 encode lines) and `docs/system7-asset-inventory.md:104` (the command and "the four formats").
- [ ] **Step 6: Run the tests and build** — Each package's `dist/assets` holds two sprites. — `pnpm test --maxWorkers=3 && pnpm build:source`
- [ ] **Step 7: Commit** — `git commit -m "feat(sound): ship sprites as ogg and m4a only"`

**Validation:** `pnpm build:audio && pnpm build:source`

## Phase 5: The Trash icon follows the active package

### 5.1: Draw the Trash folder's icon at render and heal a stale stored one

**Files:**
- Modify: `src/SystemFolder/SystemResources/File/ClassicyTrash.ts`
- Modify: `src/SystemFolder/Finder/Finder.tsx`
- Test: `src/SystemFolder/SystemResources/File/ClassicyTrash.test.ts`
- Test: `packages/appearance/platinum/src/assets/platinumAssets.consumers.test.tsx`

**Depends on:** none

**Interfaces:**
- Produces: `ensureClassicyTrash(fs, icon = resolveClassicyAsset("systemArt", "trashEmpty") ?? "")` creates the Trash as today with `_icon: icon`. When the Trash exists and `_icon !== icon`, it calls `fs.setMetadata(CLASSICY_TRASH_PATH, { _icon: icon })`; otherwise it writes nothing. Finder's ensure effect depends on `[fs, trashEmptyIcon]`. The Trash window's title-bar icon (`Finder.tsx:281`) is the active package's trash art, full or empty as the desktop icon is, never `dir._icon`.

- [ ] **Step 1: Write the failing tests** — ClassicyTrash: "rewrites a stale stored _icon to the current trash art" (`_icon` `"/assets/trash-empty-AbC12345.png"`; `ensureClassicyTrash(fs, "trash-empty.webp")` leaves `_icon === "trash-empty.webp"`); "journals nothing when the stored _icon is current" (a `subscribeClassicyFileSystem` listener is not called); the existing "a second call leaves the tree unchanged" stays. Platinum consumers: "the Trash window's title-bar icon follows a trashEmpty registered after mount", and "a desktop saved with another package's trash art draws the active package's after Finder mounts".
- [ ] **Step 2: Run them and see them fail** — `pnpm exec vitest run src/SystemFolder/SystemResources/File/ClassicyTrash.test.ts && pnpm --filter @classicy/appearance-platinum exec vitest run src/assets/platinumAssets.consumers.test.tsx`
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run them and see them pass** — `pnpm exec vitest run src/SystemFolder && pnpm --filter @classicy/appearance-platinum exec vitest run src/assets`
- [ ] **Step 5: Commit** — `git commit -m "fix(finder): the Trash folder's icon follows the active package"`

**Validation:** `pnpm exec vitest run src/SystemFolder`

## Phase 6: WebP images

### 6.1: A deterministic converter

**Files:**
- Create: `bin/classicyWebp.ts`
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`
- Test: `bin/classicyWebp.test.ts`

**Depends on:** none

**Interfaces:**
- Produces: `type ClassicyRgbaImage = { width: number; height: number; data: Uint8Array }` (RGBA, 8 bits per channel). `decodeClassicySourceImage(bytes: Uint8Array, kind: "png" | "jpg"): ClassicyRgbaImage` uses pngjs or jpeg-js; 16-bit samples round to `Math.round(v / 257)`; gAMA, cHRM, sRGB and iCCP are ignored (raw samples). `encodeClassicyWebp(image: ClassicyRgbaImage, options: { lossless: true } | { lossless: false; quality: number }): Promise<Uint8Array>` calls @jsquash/webp's `encode` after an explicit `init` with `codec/enc/webp_enc_simd.wasm`, read from disk and never feature-detected. Lossless is `{ lossless: 1, exact: 1, quality: 100, method: 6 }`; lossy is `{ quality, method: 6, exact: 1 }`. `decodeClassicyWebp(bytes: Uint8Array): Promise<ClassicyRgbaImage>`. `classicyPixelsEqual(a, b): boolean` compares all four channels, fully transparent pixels included. `classicyPsnr(a, b, background: "white" | "black"): number` composites both images over the background; identical images give `Infinity`.

- [ ] **Step 1: Add the devDependencies** — Pin `@jsquash/webp` exactly (`1.5.0`) in package.json. — `pnpm add -D @jsquash/webp@1.5.0 pngjs jpeg-js @types/pngjs`
- [ ] **Step 2: Write the failing tests (`// @vitest-environment node`)** — "a lossless round trip keeps every channel, color under alpha 0 included" (a 4×1 image whose second pixel is `[255, 0, 0, 0]`); "encodes identical bytes on repeated runs"; "rounds 16-bit samples to the nearest 8-bit value" (pngjs-written 16-bit fixture: 65535 gives 255, 257 gives 1, 384 gives 1, 386 gives 2); "decodes a JPEG" (a jpeg-js fixture); "classicyPsnr is Infinity for identical images and finite otherwise".
- [ ] **Step 3: Run them and see them fail** — `pnpm exec vitest run bin/classicyWebp.test.ts`
- [ ] **Step 4: Implement `bin/classicyWebp.ts`**
- [ ] **Step 5: Run them and see them pass** — `pnpm exec vitest run bin/classicyWebp.test.ts`
- [ ] **Step 6: Commit** — `git commit -m "build: a deterministic WebP converter (libwebp WebAssembly)"`

**Validation:** `pnpm exec vitest run bin/classicyWebp.test.ts`

### 6.2: Convert, then check every image in Chromium and Firefox

**Files:**
- Create: `bin/convert-images-to-webp.ts`
- Create: `bin/check-webp-in-browsers.ts`
- Test: `bin/convertImagesToWebp.test.ts`

**Depends on:** 6.1

**Interfaces:**
- Consumes: 6.1's converter.
- Produces: `CLASSICY_WEBP_SCOPE`: `packages/appearance/platinum/src/assets/art/*.png`, `packages/appearance/platinum/src/assets/wallpapers/*.{png,jpg}`, `packages/appearance/system7/src/assets/art/**/*.png`, `packages/appearance/system7/src/assets/icons/**/*.png`, `packages/appearance/system7/src/assets/wallpapers/*.png`, `assets/img/ui/earth.png` (431 files: 8 + 47 + 25 + 348 + 2 + 1). `CLASSICY_WEBP_PHOTOS` is `default.jpg` and `earth.png` by path; `CLASSICY_WEBP_PHOTO_QUALITY = 90`; `CLASSICY_WEBP_PHOTO_FLOOR_DB = 45`. `CLASSICY_WEBP_KEEP_ORIGINAL: readonly string[]` starts empty. `classicyWebpTarget(source: string): string` keeps the folder and stem with a `.webp` extension, except that `wallpapers/default.jpg` becomes `wallpapers/default_photo.webp`, since `default.png` takes `default.webp`. `chooseClassicyWebpEncoding({ losslessBytes, lossyBytes, psnrWhite, psnrBlack }): "lossless" | "lossy"` returns lossy only when both PSNRs are at least 45 and the lossy file is smaller. CLI `node bin/convert-images-to-webp.ts [path-prefix…]` writes each target in scope, or only those under the prefixes, skipping `CLASSICY_WEBP_KEEP_ORIGINAL` (and deleting a `.webp` it wrote earlier for one). It exits 1 on a lossless output that does not decode `classicyPixelsEqual` to its source, comparing `earth.png` after 16-to-8 rounding. It prints a table: source, bytes, WebP bytes, mode, PSNR. `node bin/check-webp-in-browsers.ts --browser chromium|firefox` draws each original and its WebP into a canvas and compares `getImageData`: 0 differing pixels for non-photos, at least 45 dB over white and black for photos. It exits 1 on any failure. `PLAYWRIGHT_MODULE` overrides the Playwright import; on this machine, Firefox 1555 needs `/home/robbiebyrd/rt911/node_modules/.pnpm/playwright@1.64.1/node_modules/playwright`.

- [ ] **Step 1: Write the failing unit tests** — "classicyWebpTarget maps default.jpg to default_photo.webp and the rest to <stem>.webp"; "chooseClassicyWebpEncoding picks lossy only above the floor on both backgrounds and only when smaller" (cases: 52 and 52 dB, smaller, gives lossy; 52 and 44 dB gives lossless; 52 and 52 dB, larger, gives lossless).
- [ ] **Step 2: Run them and see them fail** — `pnpm exec vitest run bin/convertImagesToWebp.test.ts`
- [ ] **Step 3: Implement both scripts; run the unit tests to pass** — `pnpm exec vitest run bin/convertImagesToWebp.test.ts`
- [ ] **Step 4: Convert everything** — Expected: 431 written, every lossless output pixel-identical; `default_photo.webp` lossy at q90 (about 52 dB); `earth.webp` lossless (lossy measured 38 dB). The `.webp` files stay uncommitted here; 6.4 to 6.6 commit each package's set with its wiring, rerunning the converter for their prefix, which writes identical bytes. — `node bin/convert-images-to-webp.ts`
- [ ] **Step 5: Check in both browsers** — Expected: both exit 0. If a non-photo fails (most likely `art/sad-mac.png`, which carries gAMA and cHRM), first embed an ICC profile equivalent to its chunks and re-check: a helper `classicyIccFromPngChunks` in `bin/classicyWebp.ts`, muxed as VP8X plus ICCP. If it still differs, add the source to `CLASSICY_WEBP_KEEP_ORIGINAL`, rerun the converter, list the file in that package's `verify:dist` exceptions, and record it in the commit message. — `node bin/check-webp-in-browsers.ts --browser chromium && PLAYWRIGHT_MODULE=/home/robbiebyrd/rt911/node_modules/.pnpm/playwright@1.64.1/node_modules/playwright node bin/check-webp-in-browsers.ts --browser firefox`
- [ ] **Step 6: Commit the scripts (not the images)** — `git commit -m "build: convert images to WebP and check them as browsers draw them"`

**Validation:** `pnpm exec vitest run bin/convertImagesToWebp.test.ts`

### 6.3: The wallpaper index knows each wallpaper's file name

**Files:**
- Modify: `src/Appearance/ClassicyWallpaperIndex.ts`
- Test: `src/Appearance/ClassicyWallpaperIndex.webp.test.ts`

**Depends on:** none

**Interfaces:**
- Produces: `buildPackageIndex` adds `fileBySrcBasename: Map<string, string>` from each entry's `src` through `basenames()` (hash stripped; `data:` sources skipped). `exactIdentity` and `resolveClassicyWallpaper` consult it after `byFile`, within each package, so a URL of the emitted file stores and draws as its identity.

- [ ] **Step 1: Write the failing tests** — Register package `pkg` with `{ name: "Azul Dark", file: "azul_dark.png", src: "/assets/azul_dark.webp" }` and `{ name: "Photo", file: "default.jpg", src: "/assets/default_photo.webp" }`. "a WebP URL stores as its identity": `portableClassicyWallpaper` of `/assets/azul_dark.webp` and of `https://cdn.example/x/azul_dark-AbC12345.webp` gives `"azul_dark.png"`, and of `/a/default_photo-Zz9_Zz9_.webp` gives `"default.jpg"`. "a WebP URL from another build draws this build's file": `resolveClassicyWallpaper("/old/assets/azul_dark-AbC12345.webp", "pkg")` gives `"/assets/azul_dark.webp"`. "identity names and old PNG paths resolve as before" (`"azul_dark.png"`, `"/assets/img/wallpapers/azul_dark.png"`). "an unregistered WebP basename stays unmatched". "two packages sharing a WebP basename resolve within the theme's package".
- [ ] **Step 2: Run them and see them fail** — `pnpm exec vitest run src/Appearance/ClassicyWallpaperIndex.webp.test.ts`
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run the wallpaper suites and see them pass** — `pnpm exec vitest run src/Appearance src/SystemFolder/ControlPanels/AppearanceManager`
- [ ] **Step 5: Commit** — `git commit -m "feat(appearance): the wallpaper index knows each wallpaper's file name"`

**Validation:** `pnpm exec vitest run src/Appearance`

### 6.4: Platinum ships WebP art and wallpapers

**Files:**
- Modify: `packages/appearance/platinum/src/assets/art/platinumArt.ts`
- Modify: `packages/appearance/platinum/src/assets/platinumAssets.ts`
- Modify: `packages/appearance/platinum/src/assets/platinumWallpapers.ts`
- Modify: `packages/appearance/platinum/src/index.ts`
- Modify: `packages/appearance/platinum/bin/verify-dist.mjs`
- Modify: `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance.themeVars.baseline.json`
- Test: `packages/appearance/platinum/src/assets/platinumWallpapers.test.ts`
- Test: `packages/appearance/platinum/src/assets/platinumLegacyWallpapers.test.ts`
- Test: `packages/appearance/platinum/src/assets/platinumAssetsFolder.test.ts`
- Test: `packages/appearance/platinum/src/assets/platinumAssets.test.ts`
- Test: `packages/appearance/platinum/src/ClassicyPlatinum.test.ts`
- Test: `packages/appearance/platinum/src/PlatinumOneRegistry.test.ts`
- Test: `packages/appearance/platinum/bin/verify-dist.test.ts`

**Depends on:** 6.2, 6.3

**Interfaces:**
- Consumes: `classicyWebpTarget` (6.2); the basename index (6.3).
- Produces: `platinumWallpaperUrl(file)` still takes the identity name and returns the URL of `classicyWebpTarget`'s file (`azul_dark.png` maps to `./wallpapers/azul_dark.webp`, `default.jpg` to `./wallpapers/default_photo.webp`). The wallpaper glob is `./wallpapers/*.webp`; the art glob is `./*.{svg,webp}`. `platinumArt()` and the static imports use `.webp` names (`apple`, `alias`, `folder-small`, `help-button`, `trash-empty`, `trash-full`, `sad-mac`, `platinum`). `PLATINUM_WALLPAPERS`, `platinum.json` and `pickDefault`'s `"default.png"` are unchanged. `verify:dist` allows art `/\.(?:svg|webp)$/` and wallpapers `/\.webp$/`; `PLATINUM_ORIGINAL_FORMAT_EXCEPTIONS: readonly string[]` is empty unless 6.2 kept an original.

- [ ] **Step 1: Regenerate Platinum's WebP files** — `node bin/convert-images-to-webp.ts packages/appearance/platinum`
- [ ] **Step 2: Update the tests to WebP sources and run them to fail** — `platinumWallpapers.test.ts`: each source is `wallpapers/<target>`. `platinumLegacyWallpapers.test.ts`: :83 compares the 2.1.8 fixture's digest with the map's constant, and :98-110 become "the map's keys equal PLATINUM_WALLPAPERS files", with no disk read. `PlatinumOneRegistry.test.ts`: `.webp` names in `dist/assets`, same counts. The core baseline JSON's three wallpaper URLs end `.webp`. `verify-dist.test.ts`: `.webp` fixtures, plus "fails on a PNG in art/ that is not an exception" and "fails when a shipped .webp differs from its source". — `pnpm --filter @classicy/appearance-platinum exec vitest run`
- [ ] **Step 3: Wire the WebP files; delete the 55 originals** — `git rm --` the 8 `art/*.png` and the 47 `wallpapers/*.{png,jpg}`, listed exactly from `git ls-files`, except any 6.2 exception. `packages/appearance/system7/bin/export-assets.mjs:489` still reads Platinum's `sad-mac.png`; 6.5 fixes that dev tool, which no test runs.
- [ ] **Step 4: Run the tests and build** — `pnpm --filter @classicy/appearance-platinum exec vitest run && pnpm exec vitest run src/Appearance src/SystemFolder/ControlPanels && pnpm build:source`
- [ ] **Step 5: Platinum parity** — `pnpm build:storybook`, then `pnpm parity:shoot` and `pnpm parity:compare` as `bin/parity/README.md` describes. Expected: AE 0 on every story.
- [ ] **Step 6: Commit** — `git commit -m "feat(platinum): WebP art and wallpapers"`

**Validation:** `pnpm build:source`

### 6.5: System 7 ships WebP; its exporter writes WebP

**Files:**
- Modify: `packages/appearance/system7/src/assets/system7Assets.ts`
- Modify: `packages/appearance/system7/src/index.ts`
- Modify: `packages/appearance/system7/bin/export-assets.mjs`
- Modify: `packages/appearance/system7/bin/export-pixel-art.mjs`
- Modify: `packages/appearance/system7/bin/selectedIcons.mjs`
- Modify: `packages/appearance/system7/bin/verify-dist.mjs`
- Modify: `docs/system7-asset-inventory.md`
- Test: `packages/appearance/system7/src/assets/system7Assets.test.ts`
- Test: `packages/appearance/system7/bin/selectedIcons.test.ts`
- Test: `packages/appearance/system7/src/System7OneRegistry.test.ts`
- Test: `packages/appearance/system7/src/System7DesktopPicture.test.ts`
- Test: `packages/appearance/system7/src/ClassicySystem7.test.ts`
- Test: `packages/appearance/system7/bin/verify-dist.test.ts`

**Depends on:** 6.2, 6.3

**Interfaces:**
- Consumes: `encodeClassicyWebp`, `decodeClassicyWebp` (6.1); `classicyWebpTarget` (6.2).
- Produces: Icons are globbed as `./icons/*/*/*.webp`, art as `./art/**/*.{webp,svg}`, wallpapers as `./wallpapers/*.webp`; cursors stay PNG. `iconLeaf` builds `.webp` paths. The six masks are imported as `./art/<…>.webp?inline` (`data:image/webp`). The `index.ts` suitcase icon is `.webp`. `SYSTEM7_WALLPAPERS` keeps its identity `file` names, and its `src` is the `classicyWebpTarget` file. `verify:dist` allows art and icons `/\.(?:svg|webp)$/`, cursors `/\.png$/` and wallpapers `/\.webp$/`; the mask allowlist names the `.webp` files, typed `image/webp`. The exporter's `write()` encodes `encodeClassicyWebp(img, { lossless: true })` (it becomes async) and writes the `icons/selected/` twin the same way. The Platinum `sad-mac` copy copies `sad-mac.webp`'s bytes. `selectedIcons.mjs` reads with `decodeClassicyWebp`. The exporter's header comment says it writes WebP.

- [ ] **Step 1: Regenerate System 7's WebP files** — `node bin/convert-images-to-webp.ts packages/appearance/system7`
- [ ] **Step 2: Update the tests and run them to fail** — `system7Assets.test.ts`: its pixel rules run on decoded WebP for icons and art, PNG chunk rules stay for cursors, masks equal `data:image/webp;base64,` of their files, the `.png` regexes become `.webp`, and the inventory names are `.webp`. `selectedIcons.test.ts`: "the committed selected icon decodes to selectedIcon(the decoded color icon)" and "re-encoding it reproduces the committed bytes". `System7OneRegistry.test.ts`: the inlined set is the dither SVG plus six `image/webp` masks, and `new URL("assets/icons-color-32-system-files-document.webp"`. `System7DesktopPicture.test.ts` and `ClassicySystem7.test.ts:881`: `.webp` regexes. `verify-dist.test.ts`: `.webp` fixtures, plus "fails on an inlined PNG mask". — `pnpm --filter @classicy/appearance-system7 exec vitest run`
- [ ] **Step 3: Wire the WebP files; delete the 375 originals** — `git rm --` the 25 `art/**/*.png`, the 348 `icons/**/*.png` and the 2 `wallpapers/*.png`, listed exactly from `git ls-files`, except any 6.2 exception. Update `docs/system7-asset-inventory.md` (the file names and the PNG rules) and the exporter's header.
- [ ] **Step 4: Run the tests and build** — `pnpm --filter @classicy/appearance-system7 exec vitest run && pnpm build:source`
- [ ] **Step 5: System 7 parity** — Per `bin/parity/README.md`: System 7's parity values are unchanged from `main`.
- [ ] **Step 6: Commit** — `git commit -m "feat(system7): WebP art, icons and wallpapers; the exporter writes WebP"`

**Validation:** `pnpm build:source`

### 6.6: The core's Earth picture

**Files:**
- Modify: `src/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons.ts`
- Modify: `bin/check-dist-imports.mjs`
- Delete: `assets/img/ui/earth.png`
- Test: `bin/checkDistImports.test.ts`
- Test: `src/Appearance/ClassicyCoreAssets.test.ts`

**Depends on:** 6.2

**Interfaces:**
- Produces: The `ui` glob covers `{png,gif,jpg,svg,webp}`, and `classicy.bg` is `ui("earth.webp")` (a literal call, as `ClassicyCoreAssets.test.ts` requires). Core invariant 18 (whole-dist): both entry bundles embed exactly `data:image/webp;base64,` plus the base64 of `assets/img/ui/earth.webp`, and no other `data:image/webp`. So `VitePluginImageTools` cannot have re-encoded it. `ClassicyCoreImportGraph.test.ts:125` stays green unchanged, since a glob is not an import.

- [ ] **Step 1: Regenerate the Earth picture** — `node bin/convert-images-to-webp.ts assets/img/ui`
- [ ] **Step 2: Write the failing gate tests** — "invariant 18 fails when the embedded earth WebP differs from assets/img/ui/earth.webp" and "invariant 18 passes when both bundles embed it byte-identical".
- [ ] **Step 3: Run them and see them fail** — `pnpm exec vitest run bin/checkDistImports.test.ts`
- [ ] **Step 4: Implement; delete the PNG** — `git rm -- assets/img/ui/earth.png`
- [ ] **Step 5: Run the tests and build** — `pnpm exec vitest run bin src/Appearance && pnpm build:source`
- [ ] **Step 6: Commit** — `git commit -m "feat: the About box's Earth picture as WebP"`

**Validation:** `pnpm build:source`

## Phase 7: Docs and verification

### 7.1: Docs and release notes

**Files:**
- Create: `docs/RELEASE-NOTES-3.6.md`
- Modify: `CLAUDE.md`
- Modify: `docs/AGENT-REFERENCE.md`
- Modify: `README.md`

**Depends on:** none

- [ ] **Step 1: CLAUDE.md** — The audio notes (formats, the restamp mode, the C locale; "two sprites" at :880); the masks' `.webp` names; Platinum's `platinum.webp`; the compressed worker and invariant 17; source maps without third-party text (invariant 16 and the packages' 10); no declaration maps; the Earth WebP (invariant 18); WebP as the packages' art, icon and wallpaper format, cursors excepted.
- [ ] **Step 2: AGENT-REFERENCE §1 and the README** — Add `dist/sample.mp4` to the copy instructions for non-URL bundlers. Hosts need nothing new for the worker.
- [ ] **Step 3: Release notes** — `docs/RELEASE-NOTES-3.6.md`: sizes before and after (unpacked and tarball, from 7.2); mp3 and ac3 gone (a host loading `platinum.mp3` or `.ac3` directly loses it); maps without third-party text; no declaration maps; WebP assets with unchanged wallpaper identities; the Trash icon fix.
- [ ] **Step 4: Commit** — `git commit -m "docs: smaller published packages"`

### 7.2: Verification

**Depends on:** 7.1

- [ ] **Step 1: Sizes** — `npm pack --dry-run --json` for the three packages, against `baseline.md`; near the Goals table (core about 18.2 MB, Platinum 4.6, System 7 3.1, total 25.9 MB unpacked). Report unpacked and tarball sizes.
- [ ] **Step 2: CI's five checks and host types** — `pnpm lint && pnpm exec tsc --noEmit -p . && pnpm storybook:typecheck && pnpm test --maxWorkers=3 && pnpm build:source && pnpm --filter classicy-example build`
- [ ] **Step 3: PDFs** — These use Playwright scripts, not the Playwright MCP. A PDF opens in the PDF viewer in the example's production build (`pnpm preview`) in Chromium and in Firefox, and in Storybook. For `file:`, bundle a harness with esbuild (`--format=iife`) over `dist/classicy.umd.js` that renders the PDF viewer on a sample PDF, open it from a `file:` URL in Chromium, and confirm the first page draws with no worker error. Run the same harness against `main`'s dist to show it is a fair test. Time the first worker start in Chromium on both dists and report the difference.
- [ ] **Step 4: Sound, maps and pixels** — An alert plays in Chromium and Firefox, with Howler's loaded source ending `.ogg`. In each published map, Classicy's sources keep their text, and a pdf.js frame still resolves to pdf.js's file and line. Final Platinum parity is AE 0, and System 7's parity values are unchanged, on the full build.
- [ ] **Step 5: Report** — Write the before and after table, the PSNR of `default_photo.webp`, any 6.2 exception, and the inflate timing into `docs/RELEASE-NOTES-3.6.md`, then commit with `docs: package size results`.

## Acceptance Criteria

- [ ] Unpacked sizes land near the Goals table (core about 18.2 MB, Platinum 4.6 MB, System 7 3.1 MB, total 25.9 MB), reported unpacked and tarball, before and after.
- [ ] In every published `.js.map`, vendor and asset sources have null text, Classicy's own sources keep theirs, and vendor indices are in `x_google_ignoreList`; core invariant 16 and the packages' invariant 10 gate it.
- [ ] No core bundle holds `data:text/javascript`; the deflated worker inflates to the installed pdfjs-dist worker, once in the UMD bundle and once in an ES chunk, never in `classicy.es.js` (invariant 17). PDFs open in Chromium and Firefox (production example), from `file:` (Chromium) and in Storybook.
- [ ] Sprites ship as ogg and m4a only; the ogg and m4a bytes and every offset equal the baseline; stamps do not depend on the locale; `pnpm build:audio` reports both packs up to date.
- [ ] No `.d.ts.map` in any `dist/types`, gated in all three checks; `verify:host-types` passes.
- [ ] Every in-scope image is WebP (or a listed exception): lossless images decode pixel-identical (Earth within half an 8-bit step), `default_photo.webp` is at least 45 dB; the browser check passes in Chromium and Firefox; Platinum parity AE 0 and System 7 parity unchanged.
- [ ] Saved themes, theme files, 2.x `data:` digests and old PNG URLs resolve as before, and a URL of a new WebP file stores as its identity name.
- [ ] The Trash window's icon follows the active package, and a stale stored Trash `_icon` is healed when Finder mounts.
- [ ] CI's five checks pass; CLAUDE.md, AGENT-REFERENCE, the README and `docs/RELEASE-NOTES-3.6.md` describe the changes.

## Self-Review

| Requirement | Delivered by |
|---|---|
| Part 1: maps keep own text; vendor and asset text gone; ignore list; gates in three checks | 1.1, 1.2 |
| Part 2: deflated worker, today's data: URI rebuilt at runtime, lazy chunk, fflate, gates, CSP unchanged | 3.1, 3.2, 3.3 |
| Part 3: ogg and m4a only, byte-identical, stamps recomputed without re-encoding | 4.1, 4.2 |
| Part 4: no declaration maps, gated | 2.1 |
| Part 5: WASM converter, lossless exact, photo floor, uniform per folder | 6.1, 6.2 |
| Part 5: browser-reference check; ICC or keep the original | 6.2, Step 5 |
| Part 5: wallpaper identities kept; new basename indexed; default.png/default.jpg clash | 6.2 (`classicyWebpTarget`), 6.3, 6.4 |
| Part 5: Trash icon fix and heal | 5.1 |
| Part 5: System 7 exporter writes WebP deterministically; inventory doc | 6.5 |
| Part 5: the Earth picture embedded byte-identical, not re-encoded | 6.6 |
| Verification 1-6 | 7.2 |
| Docs and release notes | 4.2 Step 5, 6.5 Step 3, 7.1 |

**Placeholder scan:** Every step names its file, signature, values or command. Two choices are left to the implementer, both pinned by tests: how the base64 is built (3.2), and the ICC helper's internals, written only if 6.2's browser check needs it.
**Residual risk:** Electron itself is not run: the `file:` check uses Chromium with a classic-script harness, compared against `main`'s dist. WebKit cannot launch on this machine, so Safari's m4a choice and its `data:image/webp` masks are reasoned from support tables, not observed. CI runners' locale is unknown; 4.1 makes the stamp independent of it rather than finding out.
