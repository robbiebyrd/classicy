[Upgrading](../UPGRADING.md)

### Migrating to the shared vocabulary (breaking change)

The vocabulary and cascade work (§4.0.1) renamed Classicy's state classes and
layered its stylesheet. Host CSS, end-to-end tests and code that read
Classicy's class names need these changes.

**Renamed and removed classes.** A component's state is now a bare class beside
its root, so every class that folded a state into its name is gone, and a few
strays were renamed. The table lists every class name Classicy's source
emitted before the change and no longer emits, generated from a diff of the
two source trees:

| Component | Old class | Now |
|---|---|---|
| ClassicyWindow | `classicyWindowActive` | `.classicyWindow.active` |
|  | `classicyWindowInactive` | `.classicyWindow.inactive` |
|  | `classicyWindowCollapsed` | `.classicyWindow.collapsed` |
|  | `classicyWindowDragging` | `.classicyWindow.dragging` |
|  | `classicyWindowZoomed` | `.classicyWindow.expanded` (since 3.8; it had no rule, and before 3.8 a zoomed window carried no class) |
|  | `hidden` | `.classicyWindowContents.collapsed` / `.classicyWindowContentsModal.collapsed` (the window's contents while collapsed); the global `.hidden` utility is gone |
|  | `block` | none (the contents of an expanded window carry no extra class) |
| ClassicyButton | `classicyButtonDefault` | `.classicyButton.default` |
|  | `classicyButtonDepressed` | `.classicyButton.pressed` |
| ClassicyCheckbox | `classicyCheckboxDefault` | `.classicyCheckbox.default` |
|  | `classicyCheckboxMixed` | `.classicyCheckbox.mixed` |
| ClassicyRadioInput | `classicyRadioInputDefault` | `.classicyRadioInput.default` |
|  | `classicyRadioInputMixed` | `.classicyRadioInput.mixed` |
|  | `classicyRadioInputWrapperChecked` | `.classicyRadioInputWrapper.checked` |
|  | `classicyRadioInputWrapperDisabled` | `.classicyRadioInputWrapper.disabled` |
| ClassicyMenu, ClassicyBevelButton menus | `classicyMenuItemDisabled` | `.classicyMenuItem.disabled` |
|  | `classicyMenuItemOpen` | `.classicyMenuItem.open` |
| Menu bar | `classicyDesktopMenuAppleMenu` | `classicyDesktopMenuApple` (or `[data-classicy-part="apple"]`) |
| ClassicyPopUpMenu | `classicyPopUpMenuOpen` | `.classicyPopUpMenu.open` |
|  | `select--disabled` | `.classicyPopUpMenu.disabled` |
|  | `classicyPopUpMenuButtonDisabled` | `.classicyPopUpMenuButton.disabled` |
| ClassicyListBox | `classicyListBoxDisabled` | `.classicyListBox.disabled` |
|  | `classicyListBoxOptionSelected` | `.classicyListBoxOption.selected` |
|  | `classicyListBoxOptionDisabled` | `.classicyListBoxOption.disabled` |
| ClassicyTabs | `classicyTabButtonActive` | `.classicyTabButton.selected` (tabs are `selected`, not `active`) |
| ClassicyTree | `classicyTreeNodeSelected` | `.classicyTreeNodeLabelHolder.selected` |
|  | `classicyTreeNodeDisabled` | `.classicyTreeNodeLabelHolder.disabled` |
| ClassicyTable, Finder list view | `classicyTableRowSelected` | `.classicyTableRow.selected` |
|  | `classicyTableColumnHeaderSelected` | `.classicyTableColumnHeader.selected` (the sorted column) |
|  | `classicyFileBrowserViewTableRowSelected` | `.classicyFileBrowserViewTableRow.selected` |
| ClassicyIcon, ClassicyDesktopIcon | `classicyIconActive` | `.classicyIcon.selected` |
|  | `classicyIconDragging` | `.classicyIcon.dragging` |
|  | `classicyDesktopIconActive` | `.classicyDesktopIcon.selected` |
|  | `classicyDesktopIconOpen` | `.classicyDesktopIcon.open` |
|  | `classicyDesktopIconActiveAndOpen` | `.classicyDesktopIcon.selected.open` |
|  | `classicyDesktopIconDragging` | `.classicyDesktopIcon.dragging` |
| ClassicyControlStrip | `classicyControlStripCollapsed` | `.classicyControlStrip.collapsed` |
|  | `classicyControlStripMoving` | `.classicyControlStrip.dragging` |
| ClassicyPlacard, ClassicyImageWell | `classicyPlacardDisabled` | `.classicyPlacard.disabled` |
|  | `classicyImageWellDisabled` | `.classicyImageWell.disabled` |
|  | `classicyImageWellSelected` | `.classicyImageWell.selected` |
| Disabled-only controls | `classicyComboBoxDisabled` | `.classicyComboBox.disabled` |
|  | `classicyControlLabelDisabled` | `.classicyControlLabel.disabled` |
|  | `classicyLinkDisabled` | `.classicyLink.disabled` |
|  | `classicyOutputDisabled` | `.classicyOutput.disabled` |
|  | `classicyPopUpSliderDisabled` | `.classicyPopUpSlider.disabled` |
|  | `classicySliderDisabled` | `.classicySlider.disabled` |
|  | `classicySliderTicksDisabled` | `.classicySliderTicks.disabled` |
| ClassicyDisclosure, ClassicyFileInput | `classicyDisclosureInnerOpen` | `.classicyDisclosureInner.open` |
|  | `classicyFileInputError` | `.classicyFileInputMessage.error` |
| Color pickers | `classicyColorPickerSwatchDisabled` | `.classicyColorPickerSwatch.disabled` |
|  | `classicyColorPickerCrayonSelected` | `.classicyColorPickerCrayon.selected` |
|  | `classicyColorPickerModeListItemSelected` | `.classicyColorPickerModeListItem.selected` |
|  | `classicyColorPickerSlider--red` | `classicyColorPickerSliderRed` |
|  | `classicyColorPickerSlider--green` | `classicyColorPickerSliderGreen` |
|  | `classicyColorPickerSlider--blue` | `classicyColorPickerSliderBlue` |
|  | `classicyColorPickerSlider--cyan` | `classicyColorPickerSliderCyan` |
|  | `classicyColorPickerSlider--magenta` | `classicyColorPickerSliderMagenta` |
|  | `classicyColorPickerSlider--yellow` | `classicyColorPickerSliderYellow` |
|  | `classicyColorPickerSlider--black` | `classicyColorPickerSliderBlack` |
| Drive Setup | `driveSetupList` | `classicyDriveSetupList` |
|  | `driveSetupList__tableContainer` | `classicyDriveSetupListTable` |
|  | `driveSetupList__table` | `classicyDriveSetupListGrid` |
|  | `driveSetupList__head` | `classicyDriveSetupListHead` |
|  | `driveSetupList__row` | `classicyDriveSetupListRow` |
|  | `driveSetupList__row--selected` | `.classicyDriveSetupListRow.selected` |

Four selectors also left the stylesheets without ever being emitted
(`classicyIconOpen`, `classicyIconActiveAndOpen`,
`classicyRadioInputLabelDisabled` and the bare `classicyColorPickerSlider`).
A host rule on them never matched anything, so there is nothing to migrate.

**Other breaking changes:**

- **Radio groups default to rows.** `ClassicyRadioInput`'s `align` now
  defaults to `"rows"`, which is how every group already rendered (the old
  documented `"columns"` default never applied, because its rule lost the
  cascade). Two visible effects: an explicit `align="columns"` now really
  stacks, and default groups no longer carry the
  `classicyRadioInputGroupColumns` class, so a host selector on that class
  stops matching them.
- **No `data-state`.** `ClassicyBevelButton`, `ClassicyPlacard` and
  `ClassicyImageWell` no longer set a `data-state` attribute, and the exported
  type `ClassicyBevelButtonState` is deleted. Select the state classes instead:
  BevelButton `on` → `.checked`, `pressed-off`/`pressed-on` → `.pressed`,
  `mixed` → `.mixed`, `disabled-off`/`disabled-on` → `.disabled` (plus
  `.checked` for `disabled-on`), and `.open` while its menu or panel shows;
  Placard `pressed`/`disabled` → `.pressed`/`.disabled`; ImageWell
  `selected`/`disabled` → `.selected`/`.disabled`.
- **`@classicy/classicy/scss/*` is the vocabulary.** It now resolves to
  `src/Appearance/vocabulary/` (`@use "@classicy/classicy/scss/vocabulary"`). The old
  theme partials (`appearance`, the mixins) are now Platinum's, at
  `@classicy/appearance-platinum/scss/*`, under new names: see "Migrating to
  Appearance Packages" below.
- **`.hidden` and `classicyWindowZoomed` are gone.** Classicy no longer ships
  a global `.hidden { visibility: hidden }` utility; a host that relied on it
  must define its own. A collapsed window's contents are
  `.classicyWindowContents.collapsed`.
- **A consumer `zIndex` is dropped** on `ClassicyWindow`, `ClassicyIcon` and
  `ClassicyDesktopIcon`: their state classes own stacking (§4.0.1).
- **Classicy's CSS is layered** (§1, "Cascade layers"). Unlayered host CSS and
  every host layer now beat every Classicy rule whatever the specificity, so a
  host `button { … }` or Tailwind v4's Preflight overrides Classicy's
  controls. Keep broad resets beneath Classicy in the reserved sublayer
  `classicy.base.host`, and for Tailwind v4 replace `@import "tailwindcss";`
  with the granular form shown in §1.
- **State classes are bare generic names** (`active`, `open`, `error`,
  `selected`, `disabled`, `checked`, …). A host's own global `.active { … }`
  or `.error { … }` now matches Classicy elements too and, being unlayered,
  wins. Scope such rules to your own markup (`.my-nav .active`).
- **The screen-saver cursor rule no longer uses `!important`.** It is a
  layered rule with id-level specificity, so an unlayered host
  `* { cursor: … }` now shows a pointer over a running screen saver. Scope
  host cursor rules, or put them in the reserved `classicy.base.host`
  sublayer (§1); any other host layer still outranks Classicy.
