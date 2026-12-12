---
id: 0227-1uc
title: No spurious sound load error at startup
purpose: 'Found verifying create-classicy (2026-12-02): an app scaffolded with --appearance windows98 logged "Failed to load audio sprite" on its first visit and fetched Platinum''s sprite twice.'
type: bugs
status: complete
priority: "2"
effort: S
created: "2026-12-02T19:57:44.000Z"
updated: "2026-12-12T18:39:05.441Z"
started: "2026-12-02T19:57:44.000Z"
completed: "2026-12-02T22:02:54.000Z"
tags: []
milestone: ""
due_date: ""
planned_start: ""
planned_end: ""
order: 0
links:
  stories:
    - ["0226-z98", "included"]
progress:
  "1":
    status: complete
---

# No spurious sound load error at startup

## Problem Statement

A first visit that starts in a package other than Platinum (a `defaultState`
seed, or Platinum not installed first) loads Platinum's sound pack, the
default, then switches packs while it is still loading. The switch unloaded
the half-loaded Howl, which Howler reports through `onloaderror` ("Decoding
audio data failed."), and built a second Platinum player as the fallback for
sprites the new pack lacks, fetching the same sprite twice.

**Impact:** Every such app logged an error on its first visit and downloaded
Platinum's sprite twice.

## Steps

### 1: Keep the default pack's player as the fallback

In `ClassicySoundLoad` (`ClassicySoundManagerUtils.tsx`), a switch away from
the default pack (when that pack is registered) keeps its player as the
fallback, and a switch back makes the fallback the player again. A player
Classicy unloads on purpose goes through `retireSoundPlayer`, recorded in a
`WeakSet`, and its `onloaderror` logs nothing; any other player's load error
still logs.

## Acceptance Criteria

- [x] Reducer tests: the default pack's player is kept as the stand-in when leaving it and when returning; a retired player logs no load error while others still do; three existing tests updated to the new behavior.
- [x] [MANUAL] In Chromium, a create-classicy Windows 98 app built against the fix logs no console error and fetches Platinum's sprite once.

## Files

- `src/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerUtils.tsx` - fallback reuse, `retireSoundPlayer`
- `src/SystemFolder/ControlPanels/SoundManager/ClassicySoundStateEventReducer.test.ts` - tests
- `CLAUDE.md`, `docs/RELEASE-NOTES-3.9.md` - docs

## Work Log

- 2026-12-02: PR #350 merged; released in 3.10.0.
