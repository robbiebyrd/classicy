# Release notes: 3.12

## The virtual clock keeps running across a reload (`clockPersistence`)

`ClassicyAppManagerProvider` (and `Classicy`) take a new prop,
`clockPersistence: "offset" | "absolute"`, that chooses how the desktop
state saves the virtual clock (`System.Manager.DateAndTime`).

- **`"offset"`, the new default**, saves the clock's lead over the host's
  clock (`DateAndTime.clockOffsetMs`) instead of its time. The clock keeps
  running while the page is closed, so a reload shows the right time, and the
  menu bar clock's minute tick no longer changes the saved state every
  minute. A paused clock, or one held at its upper bound, is saved as the
  moment it stopped at.
- **`"absolute"`** saves the moment the clock last showed
  (`DateAndTime.dateTime`), as 3.11 and earlier did, so a reload resumes from
  there.

It is a developer's option, never a user setting, and is never saved.
Setting the time, a time zone, Pause and Resume, and
`ClassicyManagerDateTimeLock` / `Unlock` work as before under both.

**Upgrading.** A save written by 3.11 or earlier holds `dateTime` alone and
loads as it did: under `"offset"` its first load shows the moment it was
saved at, and from then on the clock keeps running across reloads.

**Desktop state adapters and backends.** Under the default `"offset"`, the
saved state (`localStorage["classicyDesktopState"]`, and so every snapshot
a `registerClassicyStateAdapter` adapter receives) holds a running clock as
`System.Manager.DateAndTime.clockOffsetMs`, with no `dateTime`; a paused
clock, or one held at its upper bound, still holds `dateTime`. A backend
that reads `dateTime` from a snapshot reads `clockOffsetMs` too (the clock's
time at any moment is the host's time then plus it), or the host sets `"absolute"`, which keeps
`dateTime` in every snapshot as before. The change key that decides
whether to send, and `seq`, leaves both fields out.

**Projects that run on real time must set `"absolute"` in their own
project.** A project whose clock is a playback position, such as
911realtime.org ([github.com/keeping-history/rt911](https://github.com/keeping-history/rt911)),
which replays a historical day in real time, needs a returning visitor to
resume where they left off rather than skip ahead by the time they were away:

```tsx
<ClassicyAppManagerProvider clockPersistence="absolute">…</ClassicyAppManagerProvider>
// or, with the one-tag form:
<Classicy clockPersistence="absolute">…</Classicy>
```
