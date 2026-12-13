[Upgrading](../UPGRADING.md)

### Migrating icon overrides (breaking change)

Two things changed for code that registered or read icons:

- **`ClassicyIcons` is a snapshot.** The constant is only the Platinum icon
  tree as shipped. It does not reflect later `registerClassicyIcons` calls
  (`ClassicyIcons['myApp']['icon']` is `undefined` at runtime). Read icons
  through `useClassicyAsset('icons', path)` or
  `resolveClassicyAsset('icons', path)`, not the constant; keep the typed value
  `registerClassicyIcons` returns if you want autocomplete. The 2.x idiom
  `registerClassicyIcons({ applications: { ...ClassicyIcons.applications, mine } })`
  followed by a read of `ClassicyIcons.applications.mine` therefore yields
  `undefined` at runtime (no type error when the read goes through a cast).
  Drop the spread (registrations merge) and read your own key from the
  returned value. `resolveClassicyAsset` returns leaves only and
  `useClassicyAssetTree` is a hook, so a host that indexes a namespace by data
  keeps the object it registered.
- **System art and cursors moved out of the icon tree.** Platinum registers
  these as system art and cursors when `platinumAssets.ts` loads, and every
  consumer now reads the system-art key or cursor role, so registering the
  icon path no longer changes what is drawn:

| Icon path | Now drawn from | Register with |
|---|---|---|
| `system.alias` | system art `aliasBadge` | `registerClassicySystemArt(pkg, { aliasBadge })` |
| `system.apple` | system art `appleMenu` | `registerClassicySystemArt(pkg, { appleMenu })` |
| `system.desktop.trashEmpty` | system art `trashEmpty` | `registerClassicySystemArt(pkg, { trashEmpty })` |
| `system.desktop.trashFull` | system art `trashFull` | `registerClassicySystemArt(pkg, { trashFull })` |
| `ui.helpButton` | system art `helpButton` | `registerClassicySystemArt(pkg, { helpButton })` |
| `classicy.logo` | system art `aboutLogo` | `registerClassicySystemArt(pkg, { aboutLogo })` |
| `system.macosSvg` | system art `startupLogo` | `registerClassicySystemArt(pkg, { startupLogo })` |
| `ui.cursors.watch`, `hand`, `resizeLr`, `resizeUd`, `resizeU`, `resizeD`, `resizeL`, `resizeR` | the cursor role of the same name | `registerClassicyCursors(pkg, { watch, hand, … })` |

`pkg` is `"platinum"` to replace Platinum's art, or your own package's id for
art only that package uses (reads fall back to `"platinum"`). Three of
these icon paths stay registered, because the core draws their files too:
`classicy.logo`, `system.macosSvg` and `ui.cursors.hand` (the PDF viewer's
pan-tool button draws it). The others are gone (below). The screen saver's
built-in logos read `classicy.logo` and `system.macosSvg` too, when they draw;
replace those with `registerClassicyScreenSaverLogo` (from
`@classicy/appearance-platinum`).

- **Seven icon paths are gone.** They are no longer in `ClassicyIcons` or the
  Platinum icon tree, so `ClassicyIcons.system.bomb` is a type error and
  `undefined`, and `resolveClassicyAsset('icons', 'system.bomb')` returns
  `undefined`. Nothing in Classicy drew any of them. To keep one, register
  your own image under the path (`registerClassicyIcons({ system: { bomb } })`;
  the 2.1.7 images are in that release's source, under `assets/img/`):

| Removed icon path | Replacement |
|---|---|
| `system.bomb` | None |
| `system.files._229`, `system.files._232Messages` | None. Their image files never existed, so both were `""` in 2.1.x |
| `ui.halftoneSmall` | None. Classicy's halftone is system art `halftone`, a different image (an SVG dot cell Platinum uses as a mask) |
| `ui.menuDropdownArrows` | System art `popupArrows`: the same double arrow, filled with `currentColor` instead of `#221f20` |
| `ui.stripe` | None. It is a diagonal hatch; the title-bar stripes are system art `windowStripes`, a different, horizontal pattern |
| `ui.tab` | Nearest: system art `tabOutline`, the same tab shape drawn as an open outline in `currentColor` rather than filled |

- **Thirteen more icon paths are gone (3.0).** Platinum was the only reader of
  their files, which moved out of the core's `assets/` into the Platinum
  package (`packages/appearance/platinum/src/assets/`, plan 0015 §3.3), so the
  core's icon tree no longer has them. Read the replacement, which Platinum
  registers with the same file:

| Removed icon path | Read instead |
|---|---|
| `system.apple` | system art `appleMenu` |
| `system.alias` | system art `aliasBadge` |
| `system.desktop.trashEmpty`, `system.desktop.trashFull` | system art `trashEmpty`, `trashFull` |
| `ui.helpButton` | system art `helpButton` |
| `ui.cursors.watch`, `resizeLr`, `resizeUd`, `resizeU`, `resizeD`, `resizeL`, `resizeR` | the cursor role of the same name |
| `controlPanels.appearanceManager.platinum` | the Platinum package's `icon` (`getClassicyAppearancePackage("platinum")?.icon`), the same image |
| `ui.cursors.add`, `eyedropper`, `handCounting`, `highlight`, `menu`, `plus`, `precision`, `rom`, `shortcut`, `spin` | None. The files were unread and are deleted; register your own at the path (`registerClassicyIcons`) to keep one |

Read system art with `useClassicyAsset('systemArt', key)`,
`resolveClassicyAsset('systemArt', key)`, or `var(--classicy-art-<key>)` in
CSS inside a desktop ("System art", below); a cursor with
`resolveClassicyAsset('cursors', role)` or `useClassicyCursor`.
