[Upgrading](../UPGRADING.md)

### Upgrading: package knobs and the pixel-literal purge (Part H)

Platinum renders pixel-identical. What changes for hosts and package
authors:

- **Breaking: `POPUP_MENU_MAX_HEIGHT` is removed** from the public barrel
  (it was `300`). A pop-up menu's or combo box's height cap is the theme
  variable `--menu-pop-up-max-height` (Platinum `menu.popUpMaxHeight`, 300),
  which `ClassicyPopUpMenu` and `ClassicyComboBox` read once per opening.
  `classicyPopUpMenuPlacement(anchor, contentHeight, viewportHeight,
  selected?, maxHeightCap?)` takes the cap as a new last argument; omitted,
  it is Platinum's 300. Code that imported the constant reads the variable
  (`readClassicyThemeVar("--menu-pop-up-max-height", undefined, el)`) or
  passes its own cap.
- **Breaking for packages: two more reserved name spaces.** A measurement
  whose variable is one of the named derivations (`CLASSICY_THEME_DERIVATIONS`), or
  starts with `--color-` (H-R16), is skipped by the walker with a warning and
  refused as a knob. Rename such a family or key (§8, "Reserved names").
- **Breaking for host CSS: more sizes are derivations.** Part H added 84
  named derivations (the tab, slider, QuickTime, Finder, startup-screen and
  window-chrome sizes among them; §8, "Named derivations"). They are values
  `getThemeVars` sets, so a host that overrides an input variable such as
  `--window-padding-size` no longer moves them: change the theme, or
  override the derived variable (the "Overriding sizes from a host" table).
- **Breaking for standalone components: no pixel fallbacks.** Classicy's
  stylesheets read their sizes as `var(--x)` with no `Npx` fallback, and the
  knob variables (`--dialog-alert-min-width`, `--pager-cell-height`, …) are
  new. A component rendered outside `ClassicyDesktop` needs the full
  `getThemeVars(theme)` spread on its wrapper (§1), or those declarations
  are invalid at computed-value time and compute as `unset`.
- **Breaking for SCSS hosts that `@use` Platinum's mixins**
  (`@classicy/appearance-platinum/scss/*`). No mixin name or parameter
  changed, but two now read knob variables only `getThemeVars` emits:
  `platinum-menu-frame` reads `--menu-frame-border-width`, `-bevel-width`,
  `-shadow-start`, `-shadow-gap` and `-shadow-width`, and
  `platinum-scrollbars` reads `--scrollbar-thumb-grip-width` and `-height`.
  Inside a desktop every theme emits them (they were Platinum's alone, and
  a package that `@use`s the mixins declared them in its own
  `defaults.measurements`, until story 0225-ci7 put them on the core
  floor); a host that includes the mixins anywhere else spreads
  `getThemeVars(theme)` there too. The inset shadows of the `platinum-window-*` and
  `platinum-depressable-*` mixins and of the scroll-bar track now read the
  derivation `--control-frame-width` (border × 2) where they computed
  `--window-border-size * -2`, so a host that overrides only
  `--window-border-size` on a subtree no longer moves them: it overrides
  `--control-frame-width` as well.
- **New: package knob families** (§8, "Package knob families"). Platinum's
  `defaults.measurements` gains 21 families (95 keys), emitted as
  `--<family>-<key>`. A package can resize pixel-matched surfaces by
  overriding the values (84 of them are structural: base stylesheets read
  them). Theme files may carry them; an exported theme carries all of them.
- **Visual change: the Appearance Manager's Options tab** now shows six
  groups under Platinum (Control strip, Menu frame, Pager, Balloon help, Pop
  up slider, Scrollbar; 42 knobs) instead of "The Platinum package has no
  options." (H-R4).
- **Changed signature: `withDefaultThemeMetrics(theme, defaults?)`.** It
  takes the defaults to fill from, family → key → number
  (`ClassicyThemeMeasurementDefaults`), and returns
  `ClassicyThemeWithMetrics<T>`. Called with one argument it still fills only
  the core five. To complete a package's families as well, pass
  `classicyThemeMeasurementDefaults(theme.package)` (new; Platinum's floor
  merged with the package's own values). `withDefaultThemeMetricsList(themes,
  defaultsFor?)` takes a per-theme picker, and the new
  `withoutDefaultThemeMeasurements(theme, defaults)` is its inverse.
- **Persisted state is smaller.** A stored theme keeps only the package-family
  values a user changed (`sanitizeStateForPersistence`, H-R17); `getThemeVars`
  fills the rest from the theme's package when it reads it, so a later change
  to a package's knob defaults reaches existing users. The same strip is
  applied to the active theme before saved state, or a host's
  `defaultState`, is merged over the defaults, by
  `withoutDefaultActiveThemeMeasurements(state)`
  (`ClassicyAppManagerUtils.tsx`). It reaches the public barrel but is
  `@internal`, for `ClassicyAppManagerProvider` alone: hosts never call it,
  and it may change without notice.
- **New: `popupAnchorInset` may be a function.** `ClassicyBevelButton`'s
  `popupAnchorInset` also accepts `(button) => Partial<ClassicyBevelPopupRect>`,
  called each time the surface opens, so the inset can be read from theme
  variables (the Control Strip reads `--strip-menu-overlap` this way).
- **Fixed: a pop-up slider dragged away and back to its starting value**
  now reports the return (`onChange` fires): the drag compared each value
  against the value at press time, not the last one it reported.

Two names in the Part H work were dropped before release and never shipped:
the `crashScreen.artWidth` knob and the `controlStripPopup` family (now
`stripMenu.overlap`).
