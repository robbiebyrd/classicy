---
id: 0292-ya2
title: 'Kaleidoscope 5.1: The pixel check in a browser'
purpose: '`check:pixels` compares a converted package in a real browser with Scriptoscope''s drawing, pixel by pixel.'
type: chor
status: in_progress
priority: "3"
effort: L
created: "2026-12-29T03:59:42.667Z"
updated: "2026-12-29T18:04:42.090Z"
started: "2026-12-29T18:04:42.090Z"
tags:
  - kaleidoscope
  - testing
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 26
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - packages/kaleidoscope-converter/scripts/host/index.html
      - packages/kaleidoscope-converter/scripts/host/main.tsx
      - packages/kaleidoscope-converter/scripts/host/vite.config.ts
      - packages/kaleidoscope-converter/scripts/lib/hostPage.ts
      - packages/kaleidoscope-converter/scripts/checkPixels.ts
      - packages/kaleidoscope-converter/scripts/findLeaks.ts
      - packages/kaleidoscope-converter/src/models/fills.ts
      - packages/kaleidoscope-converter/src/models/drawFrame.ts
      - packages/kaleidoscope-converter/src/models/fills.test.ts
  stories:
    - ["0291-szv", "depends"]
  plans:
    - ["0026-dxy", "included", ["5.1"]]
progress:
  "1":
    status: pending
  "2":
    status: pending
  "3":
    status: pending
  "4":
    status: pending
  "5":
    status: pending
  "6":
    status: pending
  "7":
    status: pending
sessions:
  - 2678c51f-c2f6-4ec3-a511-c0899cc95d4b
---

# Kaleidoscope 5.1: The pixel check in a browser

## Problem Statement

The checks so far compare a model drawn in memory; only a browser shows what the CSS draws. This section moves the fills into one module that the drawing and the CSS share, and adds a check host, a page helper, `checkPixels.ts`, and `findLeaks.ts`, which lists the paint properties Platinum still sets on a converted part.

This story is section 5.1 of implementation plan `0026-dxy` ("The pixel check in a browser"). The plan holds each step's full text, the interfaces the section consumes and produces, and the design it comes from (`0025-azx`).

**Impact:** A difference between the model and what a browser draws would go unseen.

## Steps

### 1: Move the fills into one module, test first

`fills.test.ts`: `it.each` over `solid`, `tile`, `tile-end` and `stretch`, at the lengths 7, 40 and 41 with a period of 4: `drawFill` gives the pixels 3.4 describes for that mode (for `stretch`, `floor((x + 0.5) * 4 / length)`), and `fillLayer` gives `repeat-x` from the start for `tile`, from the end for `tile-end`, and `no-repeat` at `100%` of the stretch for `solid` and `stretch`. The full text is Step 1 of plan `0026-dxy`, section 5.1. Command: `pnpm --filter @classicy/kaleidoscope-converter exec vitest run src/models src/emit/frameCss.test.ts`

### 2: Write the host

A Vite and React app under `scripts/host/`, built with `base: "./"` into `.work/pixels/host`. The full text is Step 2 of plan `0026-dxy`, section 5.1.

### 3: Write the page helper

`scripts/lib/hostPage.ts`: `export async function openHost(conversion: Conversion, options: { browser: "chromium" | "firefox" }): Promise<{ page(query: string): Promise<Page>; close(): Promise<void> }>`. The full text is Step 3 of plan `0026-dxy`, section 5.1.

### 4: Write `checkPixels.ts`

In order. The full text is Step 4 of plan `0026-dxy`, section 5.1.

### 5: Write `findLeaks.ts`

The full text is Step 5 of plan `0026-dxy`, section 5.1.

### 6: Build the core, then run the check on the document window

Expected: the fills all equal; `window.document` active, inactive and collapsed at four sizes with 0 pixels different; the five gestures hold. The full text is Step 6 of plan `0026-dxy`, section 5.1. Command: `pnpm build:source && nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part window.document`

### 7: Commit

Message: `test(kaleidoscope): the browser pixel check and the leak finder`. The full text is Step 7 of plan `0026-dxy`, section 5.1. Command: `git add packages/kaleidoscope-converter/scripts packages/kaleidoscope-converter/src/models packages/kaleidoscope-converter/src/emit/frameCss.ts`

## Acceptance Criteria

- [ ] VERIFY: nice -n 15 pnpm --filter @classicy/kaleidoscope-converter exec node scripts/checkPixels.ts --part window.document
- [ ] `check:pixels` compares a converted package in a real browser with Scriptoscope's drawing, pixel by pixel.
- [ ] The work is committed with the message section 5.1 gives, and the commit holds only the files this story names.

## Files

- `packages/kaleidoscope-converter/scripts/host/index.html` - New: The small host the browser checks shoot
- `packages/kaleidoscope-converter/scripts/host/main.tsx` - New: The small host the browser checks shoot
- `packages/kaleidoscope-converter/scripts/host/vite.config.ts` - New: The small host the browser checks shoot
- `packages/kaleidoscope-converter/scripts/lib/hostPage.ts` - New: Starts the check host and opens a page on it
- `packages/kaleidoscope-converter/scripts/checkPixels.ts` - New: The on-demand browser check
- `packages/kaleidoscope-converter/scripts/findLeaks.ts` - New: Lists what Platinum still paints on a converted part
- `packages/kaleidoscope-converter/src/models/fills.ts` - New: One fill drawn, and the same fill as a CSS background layer
- `packages/kaleidoscope-converter/src/models/drawFrame.ts` - Changed: A frame model drawn as the CSS draws it
- `packages/kaleidoscope-converter/src/models/fills.test.ts` - Tests

## Work Log
