---
id: 0223-a0y
title: Classicy's bundles throw on import outside a browser, so server-rendering hosts can't import them
purpose: Let Next.js, Remix and Astro hosts import and server-render Classicy without client-only dynamic imports.
type: bugs
status: complete
priority: "2"
effort: M
created: "2026-11-24T05:12:03.872Z"
updated: "2026-12-12T18:38:13.892Z"
started: "2026-11-24T05:21:58.127Z"
completed: "2026-12-12T18:37:30.485Z"
tags:
  - ssr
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
      - bin/check-dist-imports.mjs
      - packages/appearance/platinum/bin/verify-dist.mjs
      - packages/appearance/system7/bin/verify-dist.mjs
      - docs/AGENT-REFERENCE.md
      - README.md
  web:
    comparison: https://github.com/saschb2b/react-ui-os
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
---

# Classicy's bundles throw on import outside a browser, so server-rendering hosts can't import them

## Problem Statement

Importing `@classicy/classicy` anywhere without a DOM throws `ReferenceError: document is not defined` at module load. A Next.js, Remix or Astro host that server-renders cannot import Classicy at all: it has to hide every import behind `dynamic(() => import(…), { ssr: false })` or a client-only island. Found during the react-ui-os comparison on 2026-11-24 with `node --input-type=module -e "await import('./dist/classicy.es.js')"`.

The first culprit is a dependency, not Classicy's code. `@mdxeditor/editor`, bundled for the rich text editor, pulls in micromark's `decode-named-character-reference`. Its `exports` map has a `browser` condition (`index.dom.js`, which runs `document.createElement('i')` at load) and a `default` (`index.js`, a lookup table). Vite's library build resolves `browser`, so the published 3.7.0 ES bundle has `const v3 = document.createElement("i");` at top level, and the UMD bundle carries the same decoder. Other load-time browser reads may be hiding behind this one (the store's first `localStorage` read is a candidate) and only surface once it is fixed.

**Issue:** `dist/classicy.es.js:44193` in `@classicy/classicy@3.7.0`, from `decode-named-character-reference@1.3.0/index.dom.js:5`.

**Impact:** Server-rendering hosts cannot use Classicy without client-only imports, while react-ui-os, a comparable library, imports and renders on a server. The `"use client"` story depends on this one.

## Steps

### 1: List every load-time browser access

After `pnpm build:source`, import each published bundle in a plain Node child process with no DOM globals: the core's ES bundle, the core's UMD bundle via `require`, and Platinum's and System 7's ES and UMD bundles. Fix and re-run until each imports, recording every culprit in the work log.

### 2: Resolve the decoder to its default entry

In the library builds, make `decode-named-character-reference` resolve to its `default` entry (`index.js`): a Vite `resolve.alias` to the resolved file, or a resolver plugin that drops the `browser` condition for this one package. Confirm the rich text editor still decodes named character references (its tests and its Storybook story).

### 3: Fix the other load-time accesses

Move every other access found in step 1 into the function that needs it, or guard it with `typeof document === "undefined"`, following the existing guards (the style injector already skips without a `document`).

### 4: Server render without throwing

`renderToString` of `<ClassicyAppManagerProvider><ClassicyDesktop /></ClassicyAppManagerProvider>` with Platinum imported must not throw; it may render a static shell that the client completes. Hydrating that shell must not log a mismatch, or the expected difference is documented.

### 5: Gate it in verify:dist

Add an invariant to the core's `bin/check-dist-imports.mjs` and both packages' `bin/verify-dist.mjs` that imports each bundle in a child Node process without DOM globals and fails on any throw. Add a test that server-renders the desktop.

### 6: Document server rendering

Describe in `docs/AGENT-REFERENCE.md` §1 and the README what renders on the server and what waits for the client.

## Acceptance Criteria

- [x] VERIFY: `node --input-type=module -e "await import('./dist/classicy.es.js')"` exits 0 from the repo root after `pnpm build:source`.
- [x] VERIFY: Platinum's and System 7's ES bundles import in Node the same way, and `require()` of each package's UMD bundle, the core's included, succeeds in Node.
- [x] VERIFY: `pnpm build:source` fails through the new verify:dist invariant when a bundle touches `document`, `window`, `localStorage` or `navigator` at load (shown by a fixture or by locally reverting the fix).
- [x] VERIFY: A test server-renders the desktop with Platinum registered and asserts that it does not throw.
- [x] [MANUAL] The rich text editor still decodes named character references (`&amp;`, `&eacute;`) in Storybook in Chromium and Firefox after the fix.
- [x] `docs/AGENT-REFERENCE.md` §1 and the README describe server rendering.

## Files

- `vite.config.ts` - Resolve `decode-named-character-reference` to its default entry.
- `bin/check-dist-imports.mjs` - New invariant: the bundles import in Node without DOM globals.
- `packages/appearance/platinum/bin/verify-dist.mjs` - The same invariant for Platinum's bundles.
- `packages/appearance/system7/bin/verify-dist.mjs` - The same invariant for System 7's bundles.
- `docs/AGENT-REFERENCE.md` - Server rendering in §1.
- `README.md` - Server rendering for hosts.

## Work Log

### 2026-11-24T09:57:09.998Z - Implemented on feat/fr-ssr-state: 1ade93a67, 4c799411d, 7f712112e, 0479a7a0e; fix round 1 (Fable review: storage read on Node 25/26, gate, inlined loader; 7 minors): 96f1adf59, 1f3986f89, e2a0dca67, 4243908f2, 0c9f0e09a; fix round 2 (require() speed, file-URL sourceURL, browser require refused at build): 6a3683130, cabc84240, 3c70ec0d9, f262cea05; fix round 3 (Jest 29 jsdom setting documented and proven; Node floor 20.19/22.12 via process.features.require_module): aa5db993b, 2d454dcae. Controller ruling: classicy.umd.js kept, require -> .umd.cjs loader under the node condition only. CI five pass at f262cea05 (9250 tests); round 3 touched loader/docs only (build:source and touched tests pass). Controller re-ran criterion 1 on Node 24.19.0: ES import and require ok. Criterion 5 (manual) is the owner's: the implementer's built-Storybook check in Chromium 156 and Firefox 157 is supporting evidence. jsdom 'No codec support' sound error found here is assigned to 0225-ci7's track (sound manager owner).

### 2026-12-02T22:32:49.044Z - 2026-12-02 status sync (from the feature-review ledger and git). Since Nov 24: three fable review rounds on the track branch (I1-I3 storage guard/Node gate/Node-target bundle, then N1-N3 require() speed and esbuild CJS, then R1/R2 Jest 29 and Node floor), landed as 1ade93a67..aa5db993b/2d454dcae; CI five passed (9250). Merged into feat/feature-review as Integration A (8dfa26f40; Node import/require ok, Chromium 13/13), later carried through merges 9672e6533, bf379b765 (Windows 98 loads in Node/require, fixes ff6c4291e), eb2673170 and 44aa5afaf. Rulings kept: .umd.js name and main unchanged, require maps to a CommonJS loader only under the node condition (a 4.0 UMD rename stays an owner option). Criteria 1-4 and 6 done earlier; criterion 5 (rich text editor named character references in Chromium and Firefox) stays manual for the owner. In flight: nothing for this story. Draft PR #347.

### 2026-12-03T16:29:40.294Z - 2026-12-03: After main's #357 one-tab lock merged into PR #347, this story's host-runtime check caught a regression: ClassicyDesktop starts the lock in a state initializer, which a server render runs, and Node 24 has navigator.locks and BroadcastChannel, so the packed packages server-rendered the desktop's shell but never exited. Fixed in f525a18a7: startClassicySessionLock does nothing without window and document. Full local check and the PR's CI and PR Preview runs pass.

### 2026-12-12T18:38:13.892Z - Closed on the owner's approval (2026-12-12 status audit): the work shipped in PR #347 (squash f55cfe560); the manual verify criterion was checked on the owner's word.
