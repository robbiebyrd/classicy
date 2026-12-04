# Release notes: 4.0, removed APIs

4.0 removes every API 3.x marked deprecated. Each entry says what it was,
what to use instead and, where it helps, the line before and after. Saved
desktop state from 3.x still loads: only code-facing APIs went, never a
migration that reads an old saved shape.

## App registration

### `registerAppEventHandler(prefix, handler)`

Routed actions whose type starts with `prefix` to `handler`, and recorded no
manifest (so no balloon help, no stack-script discovery, no dev-mode state
check). Use `registerApp`, which takes the same `prefix` and `handler` beside
the app's described manifest. Behavior is the same: a prefix registered
twice still routes to the first handler.

```ts
// 3.x
registerAppEventHandler("ClassicyAppNotes", notesReducer);
// 4.0
registerApp({
  id: "Notes.app",
  description: "Keeps short notes.",
  prefix: "ClassicyAppNotes",
  handler: notesReducer,
  actions: { ClassicyAppNotesAdd: { description: "Add a note." } },
});
```

### `registerClassicyUntrustedActionAllowlist(type)`

Added an action type to the allowlist an untrusted dispatch (a HyperCard
stack script) must clear. Declare the action in a manifest with
`scriptable: true` instead; it is added to the same allowlist, can never pass
the guarded-route floor, and has its script arguments checked against its
`params`. A reviewed effect with no reducer of its own needs no `prefix` or
`handler`. `isUntrustedActionAllowed`, `isUntrustedActionAllowlisted` and
`getClassicyUntrustedActionAllowlist` remain.

```ts
// 3.x
registerClassicyUntrustedActionAllowlist("ClassicyAppMyCustomEffect");
// 4.0
registerApp({
  id: "MyHost.app",
  description: "The host's reviewed stack-script effects.",
  actions: {
    ClassicyAppMyCustomEffect: { description: "Show the score.", scriptable: true },
  },
});
```

### `activateApp(ds, appId)`

An alias of `focusApp`. Call `focusApp(ds, appId)`. The
`ClassicyAppActivate` action is unchanged.

### `isFinderData(data)`

Finder's hand-rolled type guard for `apps["Finder.app"].data`. Use
`parseAppData<FinderData>("Finder.app", data)`, which checks the data against
Finder's registered state schema and returns it typed, or `undefined`.

```ts
// 3.x
const finder = isFinderData(raw) ? raw : {};
// 4.0
const finder = parseAppData<FinderData>("Finder.app", raw) ?? {};
```

## `ClassicyApp` props

### `noDesktopIcon`

Kept an app off the desktop. Pass `showDesktopIcon={false}`.

### `inApplicationsFolder`

Listed the app in the Applications folder. Pass `showInApplicationsFolder`
(it defaults to `true`; `showInApplicationsFolder={false}` keeps an app out).

```tsx
// 3.x
<ClassicyApp id="TV.app" name="TV" icon={icon} noDesktopIcon inApplicationsFolder />
// 4.0
<ClassicyApp id="TV.app" name="TV" icon={icon} showDesktopIcon={false} />
```

## Sound

### `ClassicySoundStateEventReducer` and `seedSoundState`

The impure sound reducer (it built Howler players and played inside the
reducer, twice under StrictMode) and its seed, kept for a sound provider of
the host's own. Mount `ClassicySoundManagerProvider` (`Classicy` and
`ClassicyAppManagerProvider` already do), which reduces with the pure
`classicySoundStateReducer`, seeds with `seedClassicySoundState`, builds the
players with `buildClassicySoundPlayers` and runs the queued plays with
`runClassicySoundCommand`. They are no longer re-exported from
`ClassicySoundManagerContext` either. The sound reducer's warning for an
unknown action is now logged under the `ClassicySoundManager` subsystem.

### `CLASSICY_ALERT_SOUNDS` and `DEFAULT_ALERT_SOUND`

Platinum's seven alert sounds and its default, Sosumi, as constants. The
alerts come from the active sound pack: read them with
`classicyPackAlerts(pack)`, the default with `classicyPackDefaultAlert(pack)`
and the alert that plays with `resolveClassicyAlertSound(pack, stored)`.

### `ClassicyDesktopMenuWidgetSound`

The menu-bar mute toggle, not mounted since sound moved to the Control Strip.
Use the Control Strip's Sound module (`classicy-sound`), shown by default;
under the Windows shell it is the taskbar's volume icon. Its class,
`classicyDesktopMenuWidgetSound`, is gone from the vocabulary and from
Windows 98's stylesheet.

## No-op props and their classes

Each did nothing but add a class no stylesheet drew; the class is gone from
the vocabulary too.

| Component | Removed | Class it added |
|---|---|---|
| `ClassicyMenu` | `isSubmenu` (never read; style nested lists with `subNavClass`) | none |
| `ClassicyInput` | `isDefault` | `classicyInputDefault` |
| `ClassicySpinner` | `isDefault`, `placeholder` (the field always holds a number) | `classicySpinnerDefault` |
| `ClassicyDatePicker` | `isDefault`, `placeholder` (the fields always show a date) | `classicyDatePickerDefault` |
| `ClassicyTimePicker` | `isDefault` (its `placeholder` stays) | `classicyTimePickerDefault` |

Drop the prop: `<ClassicyInput id="name" isDefault />` becomes
`<ClassicyInput id="name" />`. A host stylesheet that targeted one of the
classes matches nothing now.

## Types

### `ClassicyContextMenuOptions`

An alias of `ClassicyContextualMenuOptions`, the options
`showContextMenu(items, at, options)` takes. Import
`ClassicyContextualMenuOptions`.

## Theme variables

### `--checkbox-x-mark-font-size` and `--checkbox-x-mark-line-height`

Two derivations `getThemeVars` still emitted for a host stylesheet, read by
nothing since Platinum draws HIGOS8 Figure 2-8's X itself. A host rule that
read them sizes from `--ui-font-size` instead (they were 1.25 and 0.65 times
it). `CLASSICY_THEME_DERIVATIONS` lists 124 names.

## Platinum's SCSS

### `platinum-slider-thumb($body-gradient)`

The mixin that drew Platinum's slider indicator before 3.5, a pentagon from
the `sliderThumb` and `sliderStrikes` art, exported through
`@classicy/appearance-platinum/scss/*`. Platinum's slider is drawn from
HIGOS8 Figure 2-17 now; a host that wants the old indicator writes it from the
art, which stays registered (`var(--classicy-art-slider-thumb)`,
`var(--classicy-art-slider-strikes)`).

## Builds

### `@classicy/classicy/fonts`

A no-op entry (`dist/fonts.js` and `dist/fonts.d.ts`) kept so 2.x's
`import "@classicy/classicy/fonts"` lines resolved. An Appearance Package
registers its own fonts. Delete the import; it no longer resolves. The
`./fonts` export and its `sideEffects` entry are gone too, and the core's
`verify:dist` now fails if either file comes back.

```ts
// 3.x
import "@classicy/classicy/fonts"; // did nothing
// 4.0: no line
```
