[Reference index](../AGENT-REFERENCE.md) · §15

## 15. Visual Parity Checks (repository tooling)

For work on Classicy itself (a refactor, an Appearance Package) rather than a
consumer app: `bin/parity/` shoots every Storybook story and four example-app
screens, then compares a before set with an after set pixel for pixel. These
tools live in the repository only, not in the npm package. Full guide:
[`bin/parity/README.md`](https://github.com/robbiebyrd/classicy/blob/main/bin/parity/README.md).

**Servers on chosen ports** (record the PIDs and stop them by PID):

```bash
pnpm build:storybook   # stories are shot from the static build, never `storybook dev`
(cd storybook/storybook-static && exec python3 -m http.server 6091 --bind 127.0.0.1) &
(cd example && exec node node_modules/vite/bin/vite.js --port 5391 --strictPort --host 127.0.0.1) &   # app shots
```

**Baseline, after set, compare** (data under the gitignored `.playwright-mcp/parity/`):

```bash
pnpm parity:shoot --base-url http://127.0.0.1:6091 --out .playwright-mcp/parity/x/before   # on the base commit
pnpm parity:app   --port 5391 --out .playwright-mcp/parity/x/before
# ... make the change ...
pnpm parity:shoot --base-url http://127.0.0.1:6091 --out .playwright-mcp/parity/x/after
pnpm parity:app   --port 5391 --out .playwright-mcp/parity/x/after
pnpm parity:compare .playwright-mcp/parity/x/before .playwright-mcp/parity/x/after \
  --summary .playwright-mcp/parity/x/ae.txt
```

`--filter <regex>` limits any command to matching story ids.

- **AE 0** (ImageMagick `compare -metric AE`, no fuzz) means the two PNGs are
  pixel-identical; any other number is the count of differing pixels, and
  `compare` prints each such shot by name and exits 1. A size change is an
  error, never AE 0.
- **Chromium flags** `--disable-gpu --disable-lcd-text --disable-partial-raster`
  are always set: without them about 7% of fresh contexts render rows 1 px
  differently at half-pixel offsets (GPU compositing, subpixel text and tiled
  raster depend on timing). Shots also pin the clock, use a fresh context per
  story, pause animations, and repeat until two frames are identical.
- **Mid-time shots:** animations are paused at t=0, so `shoot --mid` also
  shoots each story that has animations once ready (or is listed in
  `--mid-stories <file>`) as `<id>@mid.png`, every animation paused at
  `--at` (default `50%` of each iteration; or a time, `400ms`) and the fixed
  Date moved on by `--mid-clock`; `compare` compares those shots by name too.
  CSS animations and transitions only: `requestAnimationFrame` and canvas
  drawing are not frozen.
- **Requirements:** Playwright 1.57.0 is a pinned root devDependency (its
  Chromium build must match between a baseline and its after set); ImageMagick
  must be on `PATH`, and the compare stops with an install hint when it is not.
