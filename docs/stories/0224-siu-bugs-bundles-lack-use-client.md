---
id: 0224-siu
title: Classicy's bundles lack "use client", so Next.js server components can't import them
purpose: Let a Next.js App Router host import Classicy components without writing its own client-component wrapper.
type: bugs
status: complete
priority: "2"
effort: S
created: "2026-11-24T05:14:19.766Z"
updated: "2026-12-12T18:38:16.417Z"
started: "2026-11-24T09:57:41.667Z"
completed: "2026-12-12T18:37:33.475Z"
tags:
  - ssr
  - nextjs
  - build
  - feature-review
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links:
  repo:
    remote: https://github.com/robbiebyrd/classicy.git
    local: ~/classicy
    files:
      - vite.config.ts
      - packages/appearance/platinum/vite.config.ts
      - packages/appearance/system7/vite.config.ts
      - bin/check-dist-imports.mjs
      - packages/appearance/platinum/bin/verify-dist.mjs
      - packages/appearance/system7/bin/verify-dist.mjs
      - README.md
      - docs/AGENT-REFERENCE.md
  web:
    comparison: https://github.com/saschb2b/react-ui-os
  stories:
    - ["0223-a0y", "depends"]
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
---

# Classicy's bundles lack "use client", so Next.js server components can't import them

## Problem Statement

Classicy's components use hooks and browser APIs, but neither published bundle starts with the `"use client"` directive: 3.7.0's `dist/classicy.es.js` and `dist/classicy.umd.js` contain it zero times. Files under a Next.js App Router `app/` folder are server components by default, so importing `ClassicyDesktop` into one fails with React's error that hooks only work in client components, and every host has to write its own `"use client"` wrapper file first.

Libraries mark their entry as a client module. Bundlers strip module-level directives, which is why react-ui-os restores it with a build banner (its tsup configs set `banner: { js: '"use client";' }`).

**Impact:** A Next.js host cannot use Classicy the way the README shows. This story only helps once the bundles import outside a browser (0223-a0y), because Next.js also renders client components on the server.

## Steps

### 1: Mark the core's entry

Make `"use client";` the first statement of the core's ES entry bundle (Rollup `output.banner` or a plugin that prepends it after bundling), ahead of the imports, with the style-injector code `injectCssPlugin` appends left after it. Decide for the UMD bundle (Next.js does not read it) and for the lazy chunks (pdf.js and its worker source), and record why in the work log.

### 2: Decide for the Appearance Packages

The packages register themselves at import, so a host must import them where the client bundle runs them: a client component or the root layout's client provider. Add the directive to their bundles if that is what makes `import "@classicy/appearance-platinum"` work there, and record the ruling.

### 3: Gate it

Add a verify:dist invariant, in the core and in both packages, that each entry bundle's first statement is the directive.

### 4: Prove it in an App Router host

Build a minimal App Router host from packed tarballs (as `verify:host-types` packs them): a server `app/page.tsx` renders a client component that imports `@classicy/classicy` and `@classicy/appearance-platinum`. `next build` succeeds and `next start` serves the desktop.

### 5: Document the Next.js setup

In the README and `docs/AGENT-REFERENCE.md` §1: the directive, where to import an Appearance Package, and how a Next.js host serves the packages' `dist/assets` files.

## Acceptance Criteria

- [x] VERIFY: After `pnpm build:source`, `head -c 13 dist/classicy.es.js` prints `"use client";`.
- [x] VERIFY: The new verify:dist invariant fails when the directive is missing from an entry bundle (shown by locally removing it).
- [x] [MANUAL] A Next.js App Router host built from the packed tarballs passes `next build` and draws the Platinum desktop in the browser, with no server-component error.
- [x] The README and `docs/AGENT-REFERENCE.md` §1 describe the Next.js setup.

## Files

- `vite.config.ts` - Prepend the directive to the ES entry bundle.
- `packages/appearance/platinum/vite.config.ts` - Directive, if step 2 rules that the packages carry it.
- `packages/appearance/system7/vite.config.ts` - Directive, if step 2 rules that the packages carry it.
- `bin/check-dist-imports.mjs` - Invariant: the entry starts with the directive.
- `packages/appearance/platinum/bin/verify-dist.mjs` - The same invariant, if the package carries the directive.
- `packages/appearance/system7/bin/verify-dist.mjs` - The same invariant, if the package carries the directive.
- `README.md` - Next.js setup.
- `docs/AGENT-REFERENCE.md` - Next.js setup in §1.

## Work Log

### 2026-11-24T11:32:37.199Z - Implemented on feat/fr-ssr-state: 84c38bcb0 (invariant 1 read imports after the directive prologue), 98a1a2d04 ("use client" on the core's ES entry; core invariant 20, packages' invariant 12), 9b2ab2272 (Next.js docs); Fable review APPROVED (0C/0I/6M); minor round 8e1fd8319 (invariant 1 fails on zero imports), 38324799a (docs: Pages Router, route handlers and server actions, other bundlers). CI five pass at 9b2ab2272 (9285 tests). Ruling (controller-confirmed): Appearance Packages carry no directive; a Next.js host imports a package from one client file. Proof: Next.js 16.4.6 host from packed tarballs, next build with Turbopack and webpack, next start and next dev, Chromium and Firefox, no console error or hydration warning (implementer and reviewer). Criterion 3 (manual) is the owner's. Found: Geneva italic cmap warning -> story 0234-exp.

### 2026-12-02T22:32:52.418Z - 2026-12-02 status sync (ledger and git). Since Nov 24: fable review APPROVED 0C/0I/6M (84c38bcb0 prologue bug, 98a1a2d04 directive and invariants, 9b2ab2272 docs; minor round 8e1fd8319, 38324799a: invariant 1 floor, Pages Router/route handler docs, Rollup MODULE_LEVEL_DIRECTIVE doc). Next 16.4.6 Turbopack and webpack, Chromium and Firefox, no hydration warning, as the implementer reported. Landed with Track A in Integration A (8dfa26f40) on feat/feature-review, then through the later merges to 44aa5afaf. CI #347 green at e266eb35c. Ruling: packages stay unmarked, hosts add one client import file. Separate pending story filed for the Platinum Geneva italic cmap warning (owner decision on font edits). Criteria 1, 2, 4 done; criterion 3 (host built from packed tarballs draws Platinum in a browser) remains the owner's manual check. Nothing in flight.

### 2026-12-12T18:38:16.416Z - Closed on the owner's approval (2026-12-12 status audit): the work shipped in PR #347 (squash f55cfe560); the manual verify criterion was checked on the owner's word.
