[Reference index](../AGENT-REFERENCE.md) · §10

## 10. Sound

`ClassicySoundManagerProvider` is mounted for you by
`ClassicyAppManagerProvider` (React context/useReducer, not Zustand). Sounds
are Howler sprite keys from the active sound pack (the bundled Platinum pack
by default).

```ts
import { useSoundDispatch, useClassicyAlertSound } from '@classicy/classicy'

const player = useSoundDispatch()
player({ type: 'ClassicySoundPlay', sound: 'ClassicyWindowOpen' })
player({ type: 'ClassicySoundPlayInterrupt', sound: 'ClassicyBeep' })  // stops current, then plays

const alert = useClassicyAlertSound()  // () => plays the configured alert sound
```

Control, window and menu **feedback sounds** (clicks, the window sounds, the
menu sounds) are not played by the components: the active Appearance
Package's hooks play them with `playClassicyAppearanceSound` (§8, "Package
hooks"), through the emitting component's dispatch. The error beep
(`ClassicySoundPlayError`) and the boot sound stay in the components.

Action types (string enum `ClassicySoundActionTypes`): `ClassicySoundPlay`
(skipped if muted, per-sound disabled, or already playing),
`ClassicySoundPlayInterrupt`, `ClassicySoundPlayError`, `ClassicySoundStop`,
`ClassicySoundDisable` / `ClassicySoundDisableOne` / `ClassicySoundEnableOne`
(muting = the `"*"` wildcard in `disabled`; toggle just the mute with
`EnableOne`/`DisableOne` `"*"` to keep per-sound choices), `ClassicyVolumeSet`
(`{ volume }` 0–100, clamped and rounded; the player's gain, kept across
pack loads),
`ClassicyAlertSound`, `ClassicySoundSetAlertSound`, `ClassicySoundSetAlertVolume`
(`{ alertVolume }` 0–100, clamped and rounded). `useSound()` reads state.
**The provider's reducer is pure** (`classicySoundStateReducer`; React calls
a reducer twice in StrictMode): the plays and stops (`ClassicySoundPlay`,
`…PlayInterrupt`, `…PlayError`, `ClassicyAlertSound`, `ClassicySoundStop`;
`isClassicySoundCommand`) are queued in the state's `commands`, each with
the mute, alert sound and levels it was queued under (`policy`: a play
followed by a mute in one batch still plays), and `ClassicySoundLoad` only
records the pack to play (`packId`, `pack`, `sprites`, `fallbackPackId`).
`ClassicySoundManagerProvider` builds the players in an effect
(`buildClassicySoundPlayers`, one Howl per pack, kept across StrictMode's
rehearsal unmount and unloaded, if the player has `unload`
(`unloadClassicySoundPlayer`), a tick after a real unmount; they reach the state as `soundPlayer`/`fallbackPlayer`
through `ClassicySoundSetPlayers`), sets each new player's gain, then runs
each queued command once on the state's players (`runClassicySoundCommand`,
then `ClassicySoundCommandsRun { through }`), so an alert keeps system gain
× alert volume even when it plays in the commit its player arrives. A
command queued before the players for the state's pack are set (a child's
mount effect) waits for them. `ClassicySoundSet { soundPlayer }` sets a
player of the host's own, which the commands then play on; the provider's
own players for the same pack leave it in place (`hostPlayerPackId`), also
when it was set from a child's mount effect, before they were built, and
the next load of another pack replaces it, as it always did, and forgets
it, so coming back to its pack plays on the provider's player for that
pack. The seed
(`seedClassicySoundState`) builds no player and returns its start state
without a window; the provider reads the persisted alert sound and volume
into it at once. Where the environment plays no audio at all (Howler's
`noAudio`, or none of the formats Howler knows: jsdom, a browser with
audio disabled; `classicyAudioAvailable`), no Howl is built
(`createSoundPlayer` returns `null`), sounds play nothing, and one `info`
entry per page (`ClassicySoundManager`, "Sound is unavailable here…") says
so, where a Howl would have logged "Failed to load audio sprite … No codec
support" as an error for every load. Where audio works, every pack gets its
Howl, so a pack whose own sources fail (an ogg-only pack where ogg does not
play, a `blob:` or extensionless URL, a missing file) logs that error, per
pack.
4.0 removed `ClassicySoundStateEventReducer` and `seedSoundState`, the
impure reducer and seed for a provider of the host's own: mount
`ClassicySoundManagerProvider`, which reduces with the pure
`classicySoundStateReducer`, seeds with `seedClassicySoundState`, builds the
players (`buildClassicySoundPlayers`) and runs the queued commands
(`runClassicySoundCommand`).
**Alert volume**: the persisted `Appearance.alertVolume` (default 100, set by
`ClassicyDesktopChangeAlertVolume` from the Appearance Manager's Sound tab) is
mirrored into sound state by the provider. Alerts — `ClassicyAlertSound` and
the sound `ClassicySoundPlayError` plays — play at system volume × alert
volume (set on that Howler sound id only); every other sound plays at the
system volume.
**Alert sounds come from the sound pack.** A pack lists the alerts the user
may pick, with display names, in `alerts` (`{ value, label }[]`, each
`value` a sprite id of the pack), and names the one played by default in
`defaultAlert`. A pack without `alerts` takes the default pack's
(Platinum's), as it takes its other sprites; `alerts: []` means none, and
alerts play nothing. Platinum's pack declares Bonk, Growl, Indigo, Quack,
Sosumi, Tabitha and Wild Eep, Sosumi by default; System 7's declares
Droplet, Indigo, Quack, Simple Beep, Sosumi and Wild Eep, Simple Beep by
default. The alert played is the stored `Appearance.alertSound` when the
active pack offers it, else the pack's default; the stored choice is never
rewritten, so switching packs and back restores it. The default state seeds
no `alertSound`, so a first session plays the active pack's default. The
store-free readers are `classicyPackAlerts(pack)`,
`classicyPackDefaultAlert(pack)` (`defaultAlert` when it is one of the
alerts, else the first) and `resolveClassicyAlertSound(pack, stored,
alertType?)` (the stored choice or Platinum's default when no pack is
known).
**Alert types** (3.8): a pack may give each alert type its own sound,
`alertTypeSounds: { note?, caution?, stop? }` (`ClassicyAlertTypeSounds`,
each a sprite id of the pack; `ClassicyAlertSoundType` is `ClassicyAlert`'s
`alertType` union). `ClassicyAlert` sends its type with the error sound it
plays on opening, `ClassicySoundPlayError { alertType }` (the fixed
variant's window sends it, through an internal context the alert provides;
every other error sound, a scrim click, a fixed modal's Escape, the
Assistant's refusal, carries none). While the stored choice is not one of
the pack's `alerts` (the default state stores none), such an alert plays
its type's sprite, else the default alert; a stored choice the pack offers
wins for every alert, and a type naming a sprite the pack lacks falls back
to the default (and is listed by `classicySoundPackMissingSprites`). Only
the pack's own: a pack never takes the default pack's. Windows 98's gives
every type Chord, Windows' message-box sound, beside its Ding beep;
Platinum's and System 7's declare none, so their alerts resolve exactly as
before (`classicyPackAlertTypeSound(pack, alertType)` is the store-free
reader).
4.0 removed `CLASSICY_ALERT_SOUNDS` (Platinum's seven) and
`DEFAULT_ALERT_SOUND` (`"ClassicyAlertSosumi"`): read the active pack with
`classicyPackAlerts` and `resolveClassicyAlertSound`.

**Sound packs**: a sound pack is one Howler audiosprite sheet registered under
a kebab-case id; a theme selects one with `sound.pack`. The earlier theme field
and the mutable sound-data record it keyed into no longer exist: persisted
state is healed on load, and a theme file that still uses the old field is
refused with a `sound.pack:` issue. Removed public symbols and their
replacements: `ClassicySounds` is now `registerClassicySoundPack` /
`getClassicySoundPack`; `loadSoundTheme` is a theme's `sound.pack`;
`ClassicySoundAction.file` is `ClassicySoundLoad { pack }`;
`ClassicyThemeSound.name` is `ClassicyThemeSound.pack`.

```ts
import { registerClassicySoundPack, CLASSICY_SOUND_SPRITE_IDS } from '@classicy/classicy'

registerClassicySoundPack({            // module scope, like the other registries
    id: 'my-pack',                     // /^[a-z0-9][a-z0-9-]{0,63}$/
    name: 'My Pack',                   // 1-64 chars
    packageId: 'my-package',           // optional provenance
    src: ['https://cdn.example/my-pack.ogg', 'https://cdn.example/my-pack.m4a'],
    sprite: { ClassicyBeep: [0, 600], ClassicyWindowMoveMoving: [700, 400, true] },
})
```

- `ClassicySoundPack` is `{ id, name, packageId?, src: string[], sprite, alerts?, defaultAlert?, alertTypeSounds? }`
  (`ClassicySoundPackSchema` validates it; an invalid pack is rejected with a
  `classicyLog` warning). `sprite` is `Record<string, [offsetMs, durationMs, loop?]>`.
  `src` entries must be resolvable by the page: `http(s)` URLs or `data:`
  URIs. The registry stores them as given and Howler resolves them against the
  page, never against the pack JSON. A pack JSON written by `pnpm build:audio`
  holds paths relative to itself (`./platinum.ogg`), so resolve them first.
  The fetched JSON must carry `id`, `name` and `sprite` (plus `src`):

  ```ts
  const json = await (await fetch(jsonUrl)).json()
  registerClassicySoundPack({
      ...json,
      src: json.src.map((s: string) => new URL(s, jsonUrl).href),
  })
  ```

  A bundled pack does the same at build time with
  `new URL('./x.ogg', import.meta.url)` or asset imports. The Platinum pack
  imports its two files, `platinum.ogg` and `platinum.m4a`
  (`packages/appearance/platinum/src/assets/sounds/platinum/`), which its
  build emits in `dist/assets/`; System 7's pack does the same with
  `system7.{ogg,m4a}`. Before 3.7 both also shipped an mp3 and an ac3, which
  no supported browser reached (Howler stops at the first it can play).
- Registry: `registerClassicySoundPack(pack)` (re-registering an id replaces
  the pack in place), `getClassicySoundPack(id)`, `listClassicySoundPacks()`
  (registration order), `playingClassicySoundPack(packs, themePackId)` (the
  pack that plays: the theme's, else the default pack), `subscribeClassicySoundPacks(listener)` and the live
  hook `useClassicySoundPacks()`. The stock `"platinum"` pack registers itself
  from `packages/appearance/platinum/src/assets/sounds/platinum.ts`. Re-registering the
  id of the pack that is currently active updates the registry but does not
  rebuild the playing Howl: the provider only reloads when the active pack id
  changes.
- **Sprite-id contract**: `CLASSICY_SOUND_SPRITE_IDS` lists the 41 sprite ids
  Classicy dispatches (it equals the Platinum sprite sheet's key set). A pack
  should define all of them. When a pack is loaded and lacks some, the manager
  logs a `warn` (`Sound pack is missing sprites; falling back to platinum`, with
  the missing ids) and plays those sprites from the Platinum pack when it is
  registered (the warning reads `…; they play nothing` when it is not); a
  sprite missing from both is not played. A pack that declares its own
  `alerts` need not define the contract's alert ids (`CLASSICY_CONTRACT_ALERT_SPRITE_IDS`, new in 3.5), only the
  alerts it declares (`classicySoundPackMissingSprites(pack)`).
  `CLASSICY_CONTRACT_ALERT_SPRITE_IDS` is the exported, `as const` list of
  Platinum's seven alert sprite ids (`ClassicyAlertBonk`, `ClassicyAlertGrowl`,
  `ClassicyAlertIndigo`, `ClassicyAlertQuack`, `ClassicyAlertSosumi`,
  `ClassicyAlertTabitha`, `ClassicyAlertWildEep`), the first seven entries of
  `CLASSICY_SOUND_SPRITE_IDS`; a pack that declares no `alerts` should define
  them.
- **Optional sprites** (3.8): `CLASSICY_OPTIONAL_SOUND_SPRITES` (`{ id,
  group, label, description }[]`; its ids `CLASSICY_OPTIONAL_SOUND_SPRITE_IDS`,
  `isClassicyOptionalSoundSprite(id)`) are dispatched by Classicy but not
  part of the contract: a pack may leave one out, its absence is never
  reported missing, and it plays only from the active pack when that pack
  defines it. The default pack never stands in for one, so a pack that
  lacks it plays nothing and stops nothing for it, even on
  `ClassicySoundPlayInterrupt`. While a pack that defines one plays, its
  label joins the sound state's `labels` (the Sound control panel's
  Disable Sounds list and HyperCard's sound picker), and leaves it when a
  pack without it loads; a pack that defines none keeps the labels array as
  it was. The one so far is `ClassicyTrashEmpty` ("System", "Empty
  Trash"), played after Special ▸ Empty Trash removes something; only
  Windows 98's pack defines it (Recycle, Windows' Empty Recycle Bin sound).
- **Single source of truth**: the active theme's `sound.pack` decides which
  pack plays. A host switches packs with `ClassicyDesktopChangeAppearanceOption
  { path: "sound.pack", value: "<pack id>" }` (the Sound tab's action: the pack
  must be shared or the active package's, and the first edit of a built-in
  theme forks it into Custom), or by activating or importing a theme that
  carries `sound.pack` (`ClassicyDesktopImportTheme`). `ClassicySoundLoad` is the provider's
  internal action: dispatching it directly works only until the provider's next
  sync, which reverts the player to the active theme's pack.
- **Boot and switching**: `ClassicySoundManagerProvider` reads
  `System.Manager.Appearance.activeTheme.sound.pack` from the persisted store
  and boots with that pack's player already built (Platinum if the pack is not
  registered yet). The sound modules register no pack themselves: with neither
  pack registered the provider builds no Howl, every sound dispatch is a silent
  no-op, and each missing pack id is logged once (`classicyLog("warn",
  "Sound", …)`). It reloads when the id changes, and when a pack registers
  after mount under the id the theme already names, with no page reload.
  Editing any other part of the theme never reloads it. The system volume
  (`ClassicyVolumeSet`) and the mute (`"*"` in `disabled`) carry over each
  reload.
- The reload is the reducer action `ClassicySoundLoad { pack, disabled }`
  (`pack` is the `ClassicySoundPack` object, not an id; `disabled` replaces the
  disabled list and defaults to the current one). The provider builds its
  Howls through `ClassicySoundLoad` (which calls `createSoundPlayer`).
- `pnpm build:audio` (`bin/make_audio_sprites.sh`) runs audiosprite over each
  `packages/appearance/platinum/src/assets/sounds/<name>/sprites/` directory (the
  default; the core ships no sprites), then over System 7's
  `packages/appearance/system7/src/assets/sounds/system7/sprites/` (WAV
  sources, no looping sprite), and writes `<name>.json` plus the
  encoded files next to it; the JSON carries `id` (the directory name), `name`,
  relative `src` and `sprite` (the files are ogg and m4a only: Howler plays the
  first it can, ogg in Chrome, Edge and Firefox, m4a in Safari), ready to feed `registerClassicySoundPack` once
  `src` is resolved. The encode is deterministic (ffmpeg runs bit-exact) and
  skipped when `<name>.sprites.sha256` still matches the sources, so an unchanged
  sound keeps its sprite bytes; `CLASSICY_AUDIO_FORCE=1` encodes anyway. Both
  packs' committed sprites are the bit-exact encode of mise's ffmpeg 8.0.1 as
  built on Linux against the distro's libvorbis and the AAC encoder, where a forced
  rebuild reproduces every file byte for byte. A build linked against other
  encoder libraries (Homebrew's on macOS) may encode the ogg
  differently; the stamp keeps an unforced build from rewriting them.
  The script and its ffmpeg shim run under bash 3.2 (macOS's `/bin/bash`) and
  later; `bin/makeAudioSprites.test.ts` refuses constructs newer than 3.2.
