# macSolaris

An Appearance Package for Classicy, converted from a Kaleidoscope scheme.

- Scheme: macSolaris
- File: macsolaris.sit
- SHA-256: `c51b5bb0bed0100534369d1c735c2f70db5b683555a5f54b5c81acd2c5427112`
- Converted by @classicy/kaleidoscope-converter 4.7.7, with Scriptoscope 0.11.0

The art in this package belongs to the scheme's author. Do not publish the package: it is marked as private.

## Use it

Install this directory as a local dependency of a host that has `@classicy/classicy` and `@classicy/appearance-platinum`, and import it once, at the host's entry:

```js
import "classicy-appearance-macsolaris";
```

Importing the directory's `index.js` by its path does the same. The package registers under the id `kaleidoscope-macsolaris`.

Keep this directory inside the host's directory. npm installs a directory as a link, and from outside the host a bundler may not find `@classicy/appearance-platinum` through that link. To keep it elsewhere, install a copy of it with `npm install --install-links <directory>`.

It holds a copy of Platinum's rules from Classicy 4.7.7. After an upgrade of Classicy to a new minor version, convert the scheme again.

## What was converted

`report.json` holds the same report as data. The files under `art/` are for a person to look at: nothing loads them.

### Exact

Drawn as Scriptoscope draws the scheme, at every size checked, or taken from the scheme as it is.

- `window.document.grow-box`
- `window.movable-modal.grow-box`
- `window.dialog`
- `window.alert`
- `window.utility-titled.grow-box`
- `window.utility-side`: a window that lacks its close box shows it all the same: the scheme draws it as part of the title bar
- `window.popup.grow-box`
- `window.zoom-alternate`
- `button.push`
- `button.default-ring`
- `bevel-button.small`
- `bevel-button.normal`
- `checkbox`
- `checkbox.alternate`
- `radio`
- `little-arrows`
- `disclosure`
- `scroll-bar.horizontal`
- `scroll-bar.vertical`
- `slider.down`
- `slider.up`
- `slider.horizontal`
- `slider.right`
- `slider.left`
- `slider.vertical`
- `progress`
- `progress.indeterminate`
- `window.header`
- `list.header`
- `list.colors`
- `desktop.text`
- `dialog.colors`
- `theme.colors`
- `desktop.pattern`

### Approximate

Drawn from the scheme, with a difference.

- `window.document`: its pieces are in an order the model does not have; a window that lacks its close, zoom or collapse box shows it all the same while it is rolled up: the scheme draws it as part of the title bar (pixels that differ: 89564)
- `window.movable-modal`: a title that fills its bar is cut elsewhere (pixels that differ: 68)
- `window.movable-alert`: a title that fills its bar is cut elsewhere (pixels that differ: 68)
- `window.utility-titled`: a title that fills its bar is cut elsewhere, in a window with no zoom box (pixels that differ: 120)
- `tabs.large`: no frontPressed art; the front art is used
- `tabs.small`: no frontPressed art; the front art is used
- `alert.colors`: no alert color; the dialog color is used

### Unchecked

Drawn from the scheme's art, with no drawing of Scriptoscope's to compare it with.

- `window.popup`: Scriptoscope has no drawing to check it against
- `scroll-bar.small`: Scriptoscope has no drawing to check it against
- `scroll-bar.double`: Scriptoscope has no drawing to check it against
- `tabs.pane`: Scriptoscope has no drawing to check it against
- `menu-bar`: Scriptoscope has no drawing to check it against
- `menu`: Scriptoscope has no drawing to check it against
- `popup-menu`: Scriptoscope has no drawing to check it against

### Not converted

The scheme has no art for these parts, or they could not be converted. What Classicy draws of them keeps Platinum's look. The colors of a window's frame and borders, which some controls use too, are the scheme's where it gives them; every other color, the grays among them, is Platinum's.

- `window.utility-untitled`: the scheme has no art for it
- `window.utility-side.grow-box`: the scheme has no art for it
- `bevel-button.large`: the scheme has no art for it
- `menu.solo`: the scheme has no art for it

### Unused

Forms that the scheme has and Classicy does not draw.

- `scroll-bar.horizontal#ghost`
- `scroll-bar.vertical#ghost`
- `scroll-bar.small#vertical-ghost`
- `scroll-bar.small#horizontal-ghost`
- `dialog.colors#inactive`
- `other-elements#-14305`: an element that no part reads, "generator"
- `other-elements#-12318`: an element that no part reads, "Popup Inactive"
- `other-elements#-12229`: an element that no part reads
- `other-elements#-9792..-9791`: 2 elements that no part reads, among them "generator"
- `other-elements#0..2`: 3 elements that no part reads, among them "generator"

## Icons

These icons of the scheme, by resource id, are registered at these places:

- -20801: `system.folders.internetSearchSites`
- -20797: `system.folders.scripts`
- -20792: `system.folders.colorsyncProfiles`
- -20744: `system.folders.internet`
- -20729: `system.folders.favorites`
- -20723: `system.folders.appearance`
- -16386: system art `appleMenu`
- -4000: `system.files.file`, `system.files.document`
- -3999: `system.folders.directory`
- -3997: system art `openFolderIcon` (registered, not drawn)
- -3996: `system.files.application`
- -3995: `system.drives.disk`
- -3994: `system.folders.private`
- -3993: `system.trash.empty`, system art `trashEmpty`
- -3992: `system.desktop.desktop`
- -3991: `system.files.deskAccessory`
- -3985: `system.files.stationaryBlack`
- -3984: `system.trash.full`, system art `trashFull`
- -3983: `system.folders.system`, `system.folders.folderSystem`
- -3982: `system.folders.appleMenuItem`, `system.folders.folderApple`
- -3981: `system.folders.startupItems`
- -3980: `system.folders.owned`
- -3979: `system.folders.dropBox`
- -3976: `system.folders.controlPanels`
- -3975: `system.folders.printMonitor`
- -3974: `system.folders.preferences`, `system.folders.folderPreferences`
- -3973: `system.folders.extensions`, `system.folders.folderExtensions`
- -3971: `system.files.preferences`
- -3969: `system.files.moverObject`
- -3968: `system.folders.fonts`, `system.folders.folderFonts`
- -3966: `system.folders.recentDocuments`
- -3965: `system.folders.recentApplications`
- -3963: `system.folders.readMe`
- -3962: `system.folders.controlStrip`
- -3961: `system.folders.sounds`
- -3960: `system.folders.help`
- -3959: `system.folders.scriptingAdditions`
- -3958: `system.folders.internetPlugIns`
- -3957: `system.folders.languageSupport`
- -3956: `system.folders.sharedLibraries`
- -3955: `system.folders.textEncodings`
- -3954: `system.folders.printerDrivers`
- -3953: `system.folders.printerDescriptions`
- -3951: `system.folders.controlPanelsDisabled`
- -3950: `system.folders.extensionsDisabled`
- -3949: `system.folders.startupItemsDisabled`
- -3948: `system.folders.shutdownItemsDisabled`
- -3947: `system.folders.systemExtensionsDisabled`
- -3946: `system.folders.assistant`
- -3945: `system.folders.utilities`
- -3944: `system.folders.applicationSupport`
- -3943: `system.folders.extras`
- -3942: `system.folders.contextualMenuItems`
- -3822: `system.error`
- -3821: `system.warn`
- -3820: `system.info`
- -3812: `system.folders.workgroup`
- -3811: `system.folders.user`
- -3810: `system.files.sound`
- -3809: `system.files.internationalization`
- -3808: `system.files.fontTrueType`
- -3807: `system.files.fontBitmap`
- -3774: `system.folders.folderSystemProtected`
- -3773: `system.folders.applicationsProtected`

These have no place in Classicy's icon tree and are registered under keys of this package's own:

- -20745: `kaleidoscope.icons.n20745`
- -16455: `kaleidoscope.icons.n16455`
- -3790: `kaleidoscope.icons.n3790`
- -3789: `kaleidoscope.icons.n3789`

A host reads one by its key, as any registered icon, while the package is active:

```js
const icon = useClassicyAsset("icons", "kaleidoscope.icons.n20745");
```
