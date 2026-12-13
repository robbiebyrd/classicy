# Sync adapters

Mirroring the file system and the desktop state to a host's backend.

Read this when you touch persistence to a backend, reconcile, or what a snapshot holds.

### File System Sync Adapters

`ClassicyFileSystem` is browser-local (localStorage-primary), but consumers can
mirror it to a backend by registering an adapter at app entry
(`src/SystemFolder/SystemResources/File/ClassicyFileSystemAdapter.ts`):

```ts
registerClassicyFileSystemAdapter({
    id: 'my-backend',
    onChange: (entry) => {},          // journal mode: every mutation, sequenced
    onSnapshot: (snapshot) => {},     // snapshot mode: debounced full tree + sha256 hash
    reconcile: async (local) => ({ action: 'useLocal' }),  // two-way boot sync
}, { snapshotDebounceMs: 500 })
```

All methods are optional (capability-based). Every mutation flows through
`writeFile`/`mkDir`/`rmDir`/`load`/`setMetadata`/`move`/`copy` — never mutate `fs.fs` or
entries directly; use `fs.setMetadata(path, patch)` for metadata changes.
Snapshots carry a sha256 hash and a persisted monotonic `seq` for drift/gap
detection. At boot, `reconcile` may return
`{ action: 'replace', tree }` to adopt a remote tree (validated, persisted,
then rebuilt via the store's `fsVersion` bump); errors always degrade to
local-wins. Derived folders (Applications, Extensions) are applied via
`applyDerivedTree()` and never journal. Design spec:
`docs/superpowers/specs/2026-07-20-filesystem-adapter-design.md`.

### Desktop State Sync Adapters

The desktop state mirrors the same way (story 0229-ymq;
`ControlPanels/AppManager/ClassicyStateAdapter.ts`, the public re-exports
of `ClassicyStateSync.internal.ts`): `registerClassicyStateAdapter({ id,
onSnapshot?, reconcile?(local, { signal }) }, { snapshotDebounceMs?,
reconcileTimeoutMs? })`. A snapshot's `state` is `sanitizeStateForPersistence`'s
JSON, the bytes localStorage holds (no field list, so a new persisted field
travels; never built-in themes or session state), with its sha256 `hash`,
the building `version`, and a `seq`; the saved clock is `DateAndTime.dateTime`
or, a running clock under the default `"offset"` clock persistence,
`DateAndTime.clockOffsetMs` (one of the two); whether to send and `seq`
follow a key that leaves both out plus the page's clock edits, so the
menu bar clock's minute tick (noted by the widget,
`DateAndTimeManager/ClassicyClockTick.internal.ts`) or a host clock running
at real speed is no change. One shared timer at the shortest debounce
(default 500 ms) sends it, one delivery per adapter at a time (the latest
after), skipping a key the adapter has; `pagehide` and `visibilitychange`
to hidden send a waiting one and make the pending localStorage write. Only
the tab holding the session (`isClassicySessionWritable()`) sends: one that
comes due while it cannot write is sent once it may, and a hand-off to
another tab sends a due one first. `ClassicyDesktop` runs the page's
first reconcile on its first client mount and draws its shell until it
settles (`useClassicyStateSyncGate`), each adapter bounded by
`reconcileTimeoutMs` (default 5000 ms, then its `signal` aborts and local
wins). An adapter that reconciles takes no snapshot until a reconcile with
it succeeds (retried after 10 s, doubling to 5 min), so a failed boot never
pushes a fresh or stale desktop over the account's copy. The context also
carries `reason` (`boot`, `retry`, `request`) and `userActed`: work the
adapter never took, a trusted `pointerdown`/`keydown` (one capture-phase
listener from the page's first reconcile on) since the desktop was drawn and
either since the last snapshot it took (or its adopted state) or with the
live state no longer that state (a change landing after its press's
snapshot), or an earlier session's, listed in
`localStorage["classicyDesktopState:unsent"]` (adapter ids that take
snapshots: added when a held adapter's snapshot comes due, a snapshot comes
due while a reconcile holds them, or a delivery fails while `userActed`, and
when the user is asked; removed when it takes a snapshot built after the
mark or its state is adopted, all by Reset PRAM). A
boot's or a retry's unmerged `replace` while `userActed` is not adopted
unasked: the adapter stays held (no timer) and the desktop shows the caution
alert `systemDialog: "syncChoice"` ("Use your saved settings on this
computer?"; Use Saved adopts, Keep Current sends this desktop;
`resolveClassicyStateChoice`), waiting for any other alert, with no default
button and the focus on the alert, not a button (`ClassicyAlert`
`defaultButtonId={null}`, HIG7 p.206); `merged: true` skips it, and a
`useLocal` while `userActed` sends this desktop. Adapters after a winning
`replace` are asked with the adopted state, and one that answers `replace`
too stays held until the host's next request; a host request during a retry
runs after it. A `replace` goes
through the localStorage load path itself (`adoptPersistedClassicyState` in
`ClassicyAppManagerUtils.tsx`: `readPersistedClassicyState` with its
container-kind check, then the active-theme refresh and drawn package's
defaults), is saved at once and applied in one synchronous step with the
desktop's remount (the gate closes, the store is replaced, the epoch key
moves), keeping the session's `availableThemes` and the browser's
`fsVersion`, and is not sent back to its source; a later
`reconcileClassicyState()` (a sign-in) is a restart. `flushClassicyState()`
saves now. Reset PRAM (`resetClassicyPersistedState`; its alert names the
other computers when an adapter takes snapshots, `useClassicyStateMirrored`)
shows the wristwatch, ignores a second click, stops saving (when the saved
state cannot be removed, it starts saving again, logs and stays on the
page, returning false), hands snapshot
adapters a first session's state with the provider's seed
(`rememberClassicyDefaultStateSeed`; bounded, 5000 ms), and marks the next
boot (`classicyDesktopState:reset`) to skip its reconcile. Nothing runs
without a `window`. Details: `docs/AGENT-REFERENCE.md` §7, "Mirroring the
desktop state"; the example's `?stateSync=<account>` mock.
