# Finder and files

The shared file system tree, the startup disk's name, Find File, Finder selection, Explorer's commands, drag and drop, and the Trash.

Read this when you touch the file system, the Finder, Find File, a file browser, or the Trash.

### Find File and search sources

Find File (`FindFile.app`, `src/SystemFolder/FindFile/`, mounted by
`ClassicyDesktop`; story 0227-815; Mac OS 8.1's, observed on Infinite Mac)
opens from the Finder's File ▸ Find… (**⌥F**, on every Finder File menu, the
desktop's too; `ClassicyAppFindFileShowFind`, which brings a running Find
File forward with its windows in their own order, as 8.1's ⌘F did) and the
Apple menu. Its rows
(`ClassicyFindCriteria.ts`: 8.1's twelve criteria and operators, plus
visibility and name/icon lock when the criterion pop-up opens with Option;
More Choices adds the first unused criterion, ten at most) are matched by
`searchClassicyFileSystem` (`ClassicyFindFileSearch.ts`): async, aborted by
its `AbortSignal`, over the live tree of the desktop's
`fileSystemStorageKey`, under every disk and the Trash, the Desktop Folder,
the Finder selection or one disk (the location is kept, `data.location`,
but a launch turns the Finder selection to all disks; its pop-up is
`analyticsPrivate`). "In the Finder selection" (8.1's) searches each
selected folder or disk, itself and all inside it, never a selected file;
dimmed with none, and a Find with none left searches all disks and keeps
that choice. The Finder selection is that of the place acted in last, a
Finder window or the desktop, that still selects something: each window
publishes its browser's `onSelectionChange` (an item that left the folder
dropped, in either view) and the Finder the desktop's icons' paths to
`ClassicyFinderSelection.internal.ts`, session only, never stored; a click
on the item already selected (`onSelectionTouch`), a window focused or a
click on the desktop or one of its icons makes that place's selection the
Finder's again (`touch`). Rows needing no read are checked first; a size (`fs.size`
takes a `signal`) or contents (Option's contents criterion, `_data` only,
never a `_url` fetch; its first 5 MiB, `CLASSICY_FIND_CONTENTS_LIMIT`,
inflated chunk by chunk when gzip, else read as text) is read only for an
item that passed them, at most four reads at once across the session
(`ClassicyFindLookups.internal.ts`), under the search's signal, yielding
every 8 ms; "is within N of" follows 8.1 as measured (N
weeks D−7N−1…D+7N, N months of 31 days D−31N−1…D+31N, days ±N). Invisible
items are found only by a visibility row, but invisible folders are
searched (the Trash's items are found); the Desktop Folder counts as
visible, and "on the desktop" lists it too. Items Found (one window,
reused; "No items were found." leaves the last results; a failed search
is a stop alert) lists Name/Size/Kind/Last Modified (Classicy's clock, as
every file browser's list view shows its dates: the zone read as the menu
bar's clock reads it, `classicyClockOffsetHours`, never the browser's,
`classicyClockDate` + `formatFinderClockDate`) with
the name highlighted as the Finder's list draws it, and a path pane
(`ClassicyListBox` options' `depth`); it is memoized, draws only the rows
in view (`ClassicyTable`'s `windowed`/`onRowsShown`) and reads a file's
size as its row is drawn, so a keystroke or an unrelated write redraws
nothing. Neither window has a title-bar icon (8.1); a running search shows
the asynchronous arrows and "Items Found:N" beside Stop. Captures:
`packages/appearance/platinum/resources/screenshots/find-file/`. Open Item
(⌥O) uses `openClassicyFileSystemPath` (Finder routing, recorded as a recent
document; a folder now opens in front, `ClassicyAppFinderOpenFolder`'s
`focus`; a document no application opens, from there, a Finder window or
the desktop, goes to Mac OS Easy Open as 8.1's: the application chosen
before for its kind, `<type>|<creator>`, while offered (`Finder.app`
`data.openWithChoices`, persisted), else the one application offered
("Auto pick if only 1 choice"), else the Finder forward with its dialog,
`data.openWith`, session only, `FinderOpenWith.internal.tsx`: the
applications that open documents, `classicyFinderCanOpenWith`, the
remembered one selected, opened through `ClassicyAppFinderOpenWith`, or
Cancel; with none, Easy Open's own stop alert in its white box, two
paragraphs; with translation off, the Finder's stop alert; never a window
of its own; the Mac OS Easy Open control panel, `EasyOpen.app` in
`ClassicyControlPanels`, sets "Always show dialog box", auto pick and
translation through `ClassicyAppFinderSetEasyOpenOption` and forgets the
choices with Delete Preferences…); Open Enclosing Folder (⌥E) uses `revealClassicyFileSystemPath` →
`ClassicyAppFinderRevealItem` (the folder's Finder window in front, the item
selected through `ClassicyFileBrowser`'s `reveal`, `Finder.app`
`data.reveal`, stripped from persistence and forgotten once shown,
`ClassicyAppFinderRevealDone`, or when that window closes; a desktop item's
icon selected),
refusing an invisible place with 8.1's alert. Closing the last window quits.
Hosts make their content findable with `registerClassicyFindSource({ id,
name, icon?, search(words, { signal }) })` (`ClassicyFindSources.ts`):
results `{ name, kind, icon?, open }`; Find File then shows Sherlock's
Search Internet tab (both packages: a ruling, System 7.5 had no Sherlock;
`registerClassicyFindSource(source, { labels: { tab, sites, site } })`
renames it, its list and the site column); a new search, Stop, Quit or the
source's `timeoutMs` (30 s) aborts it; a failing source is logged
(`classicyLog("error", "ClassicyFindFile", …)`) and the others still show;
each tab dims only for its own search.
Typed words stay out of analytics (`ClassicyInput`'s `analyticsPrivate`).
Under a package whose layout says `find.window: "filesOrFolders"` (Windows
98; finder round 5) Find File is Windows 98's **Find: All Files**
(`FindFilesOrFolders.internal.tsx`, data in `ClassicyFindFilesOrFolders.ts`;
Windows 98 SE's shell32.dll dialogs 1062 and 1066-1068, strings 9232-9250,
menu 303), mounted under the taskbar (a shell without the key has no Find),
no Apple menu item (so Start ▸ Settings ▸ Control Panel does not list it):
Start ▸ Find ▸ Files or Folders..., the Start button's Find... (Look in the
Applications folder) and F3 on the desktop or in a Finder window
(`useClassicyFindFilesKey.internal.ts`: Look in that folder, My Computer
from My Computer's window (`FIND_FILE_LOOK_IN_MY_COMPUTER`), the default
from any other Finder window; the browser's find in page prevented while the
Finder is in front) open it through `ClassicyAppFindFileShowFind`'s
`lookIn` (`data.lookIn`/`lookInSeq`, written only under the key). One window
titled "Find: All Files", "Find: Files named …", "… containing text …", "Files
of type …" as the criteria change: Name & Location (Named: names `;` or `,`
apart, a plain name found within, `*`/`?` whole-name wildcards,
`classicyFindNameSpecMatches`; Containing text, Options ▸ Case Sensitive;
Look in: Desktop, My Computer, each disk, "Local hard drives (…)", a folder
from Browse... (`FindFilesBrowseForFolder.internal.tsx`, dialog 1079) or F3;
Include subfolders, the engine's `subfolders`), Date (All files / Find all
files Modified or Created between two days, or during the previous N months
or days, a `between` row; Last accessed is dimmed: Classicy keeps no access
date) and Advanced (Of type, every type by the package's name; Size is At
least / At most N KB); Find Now, Stop, New Search (Windows' "This will clear
your current search." first) and the search animation (`find-animation`
part, the package's `findAnimation` art, shell32's AVI 151). The results
(Name, In Folder, Size "n KB", Type, Modified "M/d/yy h:mm AM") lie under the
status bar's "n file(s) found" and "Monitoring New Items": the items are
listed as they are found (the engine's `onResult`, a few times a second,
at most 2,000 new items a listing, `FindFilesListing.internal.ts`, each
listing making and sorting rows for its new items alone:
`FindFilesRows.internal.ts`, and `ClassicyTable`'s rows that grow at their
end, `ClassicyTableRowModels.internal.ts`),
a finished search runs again as the tree changes, and Stop keeps the items
found so far and watches nothing. A header click sorts the list (View ▸
Arrange Icons too), a second reverses it. A double-click opens a result;
its menu is Explorer's: Open, the verbs, Open Containing Folder, Cut, Copy,
Create Shortcut, Delete, Rename (in place), Properties (File's the same
without Cut and Copy, which are in Edit); Alt+Enter and an Alt double-click
open Properties. Registered search
sources get a fourth page (their `labels.tab`), searched by Find Now, their
results in the same list. Save Search and Save
Results are left out (Classicy has no `.fnd` documents). Platinum and System
7 keep Find File as above.
Pop-up options take `dividerBefore` (each package draws its menu divider)
and `disabled` (a dimmed item, never highlighted or chosen; each package
draws it as its dimmed menu text).
Details: `docs/AGENT-REFERENCE.md` §11, "Find File and search sources".

### File System: Shared Live Tree

Names are compared without case and kept as typed (HFS and FAT both did),
under every package: `resolve`, `move`, `writeFile`, `mkDir`, `rmDir` and
`setMetadata` find an entry by any case of its names, the exact spelling
first (`classicyFileSystemEntryKey`), so a stored tree with case-only twins
keeps each reachable; `move` onto another entry's name in any case is
`exists`, a change of case alone renames in place, `writeFile` of a twin
replaces it under its stored name, `mkDir` keeps a folder already there, and
journals spell names as stored (`fs.storedPath`).

Every `ClassicyFileSystem` for a storage key shares **one live tree**
(`sharedTrees` in `ClassicyFileSystem.ts`); `fs` is a getter onto it. Every
journaled mutation bumps a version and notifies
`subscribeClassicyFileSystem(storageKey, listener)`; `useClassicyFileSystem`
subscribes with `useSyncExternalStore`, so consumers get a fresh `fs` (and
re-render) on any change made through any instance — no store event needed.
`useClassicyFileSystemAccessor()` gives handlers a stable `() => fs` without
subscribing. `fsVersion` (`ClassicyDesktopFileSystemVersionBump`) is now only a
reload *epoch*: an instance constructed under a different epoch re-reads
localStorage into the shared record (adapter reconcile replace, Drive Setup).
A storage key's first instance (or an epoch reload with nothing stored) seeds
the live tree from a deep copy of the defaults (`copyClassicyFileSystemSeed`),
so `DefaultFSContent`, a host's `defaultFileSystem` and seed-migration entries
are never edited in place (0098).
Tests reset the trees in `src/__tests__/setup.ts`, after flushing the last
case's debounced writes into its own storage (`flushClassicyFileSystemPending`,
`ClassicyFileSystemAdapter.ts`): left pending, the next case's first instance
would drain them into its fresh storage and read them back as its tree.

Derived overlays (Applications, Extensions, Control Strip Modules) mark their
entries `_derived: true`; each rebuild drops the previous build's entries
(`withoutDerivedEntries`) so removed apps/modules don't linger in the shared
tree. Because `fs` changes identity on every mutation, effects keyed on `fs`
must be idempotent — key non-idempotent ones on a derived value (Finder's
drive icons key on `drivesKey`).

### The Startup Disk's Name

The startup disk keeps its key in every path (`CLASSICY_STARTUP_DISK_KEY`,
`"Macintosh HD"`); its shown name is resolved at render, store-free
(`File/ClassicyStartupDiskName.ts`: `classicyDriveDisplayName`,
`classicyItemDisplayName`, `useClassicyVolumeNames(fs)`,
`useClassicyDriveDisplayName(drive)`): the user's name, the drive entry's
`_volumeName`, else its key when that is not `"Macintosh HD"` (a host's seed or
an older build's rename, so no migration), else the active package's
`startupDiskName.default` (Platinum, System 7 "Macintosh HD"; Windows 98
"(C:)"), else the core's "Macintosh HD"; a user's name goes through the
package's `labeled` (Windows 98 `"{name} (C:)"`). A rename of the startup disk
(`renameClassicyFileSystemItem`; a slow second click on its desktop icon's
name, or its property sheet's name field) sets `_volumeName` through
`fs.setMetadata` and moves nothing; empty or the package's default clears it
(`setMetadata` removes a key given `undefined`, journaled in `unsetMetadata`).
Other drives keep their keys as names (with their letter under a
`driveLetter` package, below). Every surface that names a drive reads
the resolver (desktop icon, Finder titles, My Computer, Properties, file
dialogs via `ClassicyFileDialogEntry.label`/`ClassicyFileDialogVolume.displayName`,
Find File and Find: All Files, move/copy alerts); analytics and stored paths
keep the key. `docs/AGENT-REFERENCE.md` §8, "The startup disk's name".

A path shown as text is written as the package's optional `pathDisplay`
says (`{ separator?, root?: "name" | "driveLetter" }`; Windows 98
`WINDOWS98_PATH_DISPLAY`, `\` and drive letters: `C:\Documents\Report.txt`,
a drive alone `C:\`, other drives `D:`, `E:`… in tree order, which their
shown names then carry, "Zip 100 (D:)"; absent, `:` and the drive's shown
name): `formatClassicyDisplayPath(fs, path, packageId?)`,
`useClassicyDisplayPath(fs)`, and `parseClassicyDisplayPath(fs, text,
packageId?)` reading a typed path back (Run, Find: All Files' Look in)
(`File/ClassicyDisplayPath.ts`, letters in `ClassicyDriveLetters.internal.ts`,
store-free). Display only: code, storage, actions, window ids and analytics
keep `Macintosh HD:…` with `fs.separator`. Shown by Properties' Location,
Find's In Folder and Look in, Run's Browse… and the missing-shortcut
message. `docs/AGENT-REFERENCE.md` §8, "Shown paths".

### Finder Icon View Selection

`ClassicyFileBrowserViewIcons` keeps one selection for its icons
(`ClassicyIcon`'s controlled `selected` / `onSelectClick`); under every
package, as Mac OS 8's Finder (HIG7 pp.288-291): a click selects one icon,
empty space deselects, Shift/⌘/Control-click toggles one, arrows go to the
nearest icon (the desktop's `nearestIconInDirection`), typing selects by name
(1 s buffer), a drag across empty space draws `classicyFileBrowserSelect`
(the desktop marquee's base look) selecting what it touches, a slow second
click on a selected icon's name (`CLASSICY_FILE_BROWSER_RENAME_DELAY_MS`,
500) renames it in a `classicyIconRename` field (each package draws its
frame), committed through `onRenameItem` (Finder: `renameClassicyFileSystemItem`),
and Select All works in icon view. `layout.fileBrowser.keys: "windows"` adds
Explorer's Shift ranges (the rectangle the anchor's icon and the item span,
`classicyIconRectRange`), Control toggles, Control-Shift by the anchor's
state, the rectangle's Shift-adds / Control-toggles, Home/End/Page keys,
letter cycling and F2. Rules: `ClassicyFileBrowserIconSelection.ts`; the
rectangle, both views': `startClassicyFileBrowserMarquee`
(`ClassicyFileBrowserMarquee.internal.ts`). The view reports its selection
(`onSelectionChange`, the commit that draws it), which the browser's
`commandsRef`, Delete and item menus read, never the DOM. Windows-only, each
behind a layout key: press selection (`selection.selectOn`, via
`ClassicyIcon`'s `onSelectPress`), button 2 (`selection.secondaryButton`), a
drag carrying the selection (`fileBrowser.iconSelection: "view"`:
`fileDragParts`, and `moveBy` for a drop in its own folder), the list view's
rectangle and either rectangle's auto-scroll (`fileBrowser.regionSelect`),
Space/`role="option"` (`selection.keyboard`), one Tab stop
(`selection.iconNavigation: "roving"`, `tabStop`), a double-click opening the
selection (`selection.modifiers`, `openItemsFunc`), and Open first, the
default item (`isDefault`), in Finder's item menus (icons, list rows, desktop
file icons; `finder.commands: "windows"`; under `mac` the menus hold Move To
Trash or Restore alone, with no default, and a desktop file stores none).

### Pop-up Folders

A folder's window can be a pop-up window (`ClassicyWindow`
`windowType="popup"`), docked at the desktop's bottom edge with its title in
a tab, under a package whose layout sets `window.popup`. The Finder keeps
those folders' paths in its persisted data, `folderPopups`, a map of path to
`true` beside `folderViews`; a path that is not in it has a document window.
`ClassicyAppFinderSetFolderPopup { path, popup }` adds or removes a path and
ignores a missing path or a `popup` that is not a boolean, and
`ClassicyAppFinderPathsMoved` carries a folder's entry, and those of the
folders inside it, to the new path. The map does not depend on the package:
under one that draws no pop-up window the folder's window is a document
window, and it is docked again under one that does.

The map is keyed by path alone, so an entry must go with its folder, or a
later folder of that name would open as a pop-up window. While the Finder is
mounted it removes the entry of a folder that was in the tree and no longer
is, however it left: the Trash emptied, a host's `fs.rmDir` of the folder or
of one around it, or a whole tree put in place (`fs.load`, an adapter's
`replace`). It compares after the change is drawn, so a move and its
`ClassicyAppFinderPathsMoved`, or a folder removed and made again, count as
one change when sent together. An entry whose folder has not been in the tree
since the Finder mounted stays, because a synced desktop state can arrive
before the files it speaks of, and so does the entry of a generated folder
(`_derived`; Recent Documents leaves the tree while it is empty). What that
leaves, a folder deleted while no Finder was mounted or by Drive Setup's
Initialize, which loads the page again, is dropped when another folder moves
to its path: `PathsMoved` never replaces an entry in the tree, so one stored
at or under a new path is a deleted folder's. An Initialize undone because the
backend could not be reached puts back the erased folders' entries with the
files (`DriveSetupController`): the Finder sees the erased tree while the push
is awaited and has dropped them by then.

Two things set it. `FinderWindow` always passes `onPopupChange`, so a window
let go at the bottom edge, or a tab lifted off it, stores the new kind. And
under `window.popup` the folder window's View menu holds View as Window and
View as Pop-up Window, a group of their own between the two views and Reset
Column Positions, the current kind marked. Mac OS 8.5's menu has them there
("as Window", "as Pop-up Window", with no keyboard equivalent). Either command
leaves the window open: it also expands one rolled up to its title bar or
closed to its tab. `onPopupChange` does not expand, since a window dropped at
the bottom edge docks closed. Explorer's
commands (`finder.commands: "windows"`) replace the whole View menu, so it
holds neither, whatever the layout says of `window.popup`.

A closed tab is a collapsed window, and closing the window leaves its record
collapsed, so opening the folder would show a tab. The reducer expands it
(`expandFinderPopupWindow` in `FinderContext.tsx`):
`ClassicyAppFinderOpenFolder`, `ClassicyAppFinderOpenFile` for a folder or a
disk, and `ClassicyAppFinderRevealItem` for the folder that holds the item.
`ClassicyAppFinderOpenFolders` expands only the folders that were not open
before it: the Finder sends its whole list as it mounts and at each change,
which must leave a closed tab closed.

Not here: tabs are not lined up along the edge, and a dragged icon does not
open a closed tab.

### Explorer's Commands in Finder

`layout.finder.commands: "windows"` (Windows 98) gives Finder's and the
desktop's menus Windows 98 SE Explorer's commands (shell32.dll's items and
access keys); `mac` and absent keep Mac OS 8's menus byte for byte. The
shared pieces are `File/ClassicyFileCommands.internal.ts` (New ▸, Arrange
Icons ▸, Line Up Icons, Delete with a native Del, Rename, the rules
`classicyCanMakeItemIn` and `classicyCanRename`, and
`classicyDeleteConfirmation`'s three Windows 98 boxes). A folder window's
header is Explorer's status bar (`ClassicyWindow` `headerVariant: "status"`,
drawn after the contents as `classicyWindowHeaderStatus`, `role="status"`, its
parts `classicyWindowStatusPart`; `Finder/FinderStatusBar.ts`: "n object(s)"
/ "(plus n hidden)" / "n object(s) selected" from the browser's
`onSelectionChange`, the files' size, "My Computer"). A folder window's File
menu is Open ⌃O, New ▸, Delete, Rename, Close; its View menu Large Icons,
Details, Arrange Icons ▸, Line Up Icons; its white space's menu is
`ClassicyFileBrowser`'s `backgroundContextMenu(at)`; an item's menu Open,
Delete, Rename (an Extension's Properties first: its control panel,
`classicyExtensionControlPanelId`, which its double-click opens too, in
FinderContext); app shortcuts' and drives' menus lead with Open too. The
desktop's are `useClassicyDesktopCommands()` (`barMenu`, `whiteSpaceMenu(at)`,
`Desktop/ClassicyDesktopCommands.internal.tsx`), which `ClassicyDesktop`
draws as the bar's File, Edit and View (Special after them) and the
white-space menu under `finder.commands: "windows"`, its Move To Trash chord
following the user's editable shortcut. New makes "New Folder" (2)… or a registered `creates` type in the
folder (`classicyFirstFreeName`), places, selects and renames it in place
through `ClassicyFileBrowserCommands` (`place`, `select`, `rename`; both
views edit names in place, the list view in `classicyFileBrowserViewTableRename`)
or, on the desktop, `startClassicyDesktopIconRename`
(`Desktop/ClassicyDesktopIconRename.internal.ts`, session state, the field
`classicyDesktopIconRename`). Every Delete route asks first while Finder is
mounted: `moveClassicyItemsToTrash` hands the paths to Finder
(`ClassicyAppFinderConfirmDelete`, Finder's session-only `confirmDelete`,
stripped by `sanitizeStateForPersistence`) and Finder's Yes moves them with
`{ confirmed: true }`. `layout.files.names: "windows"` refuses `\ / : * ? " < >
|` in names (`isClassicyValidFileName`, `ClassicyFileNames.ts`; renames in
Windows 98's "Rename" box, the file dialog's Save and New Folder) and offers
New Folder's first free name.

Create Shortcut (10.6; File menus, item menus, a drive's and the Trash's
icon, the desktop's `barMenu`) makes a `file_shortcut` entry
(`ClassicyFileSystemEntryFileType.FileShortcut`, `_targetPath` its target,
`File/ClassicyFileShortcut.ts`): "Shortcut to <name>", "Shortcut (2) to
<name>"… beside each item, placed and selected, through
`classicyCreateShortcuts` (`ClassicyFileCommands.internal.ts`); a shortcut
to a shortcut is a copy of it. Where the item's folder takes no new item (a
drive, the Trash, a derived or read-only folder) it dispatches
`ClassicyAppFinderOfferDesktopShortcut` (Finder's session-only
`desktopShortcutOffer`, stripped by sanitize) and Finder asks Windows 98 SE's
"Windows cannot create a shortcut here." box, whose Yes makes them in the
Desktop Folder. Opening one, under every package, is Finder's
`ClassicyAppFinderOpenFile` resolving `_targetPath` in the live tree
(`getClassicySharedFileSystem`, store-free) and opening the target as its
double-click would, under the open's trust; a missing one shows "Problem
with Shortcut" under the flag (`classicyShortcutProblem`), the core's text
otherwise. An item's menu lists its handler's `verbs` after Open.

Properties (2.2, 5.27, B.10) ends every item's, Desktop Folder item's,
drive's (`buildDriveContextMenu`'s `properties`), app shortcut's (`ClassicyApp`)
and the Trash's menu, and sits after Rename in the File menus; Alt+Enter and
an Alt double-click run it (`ClassicyFileBrowser`'s `onPropertiesItems`,
`ClassicyDesktopIcon` itself). It dispatches `ClassicyAppFinderPropertiesOpen
{ paths } | { appId }` (`File/ClassicyFileProperties.ts`: the key, the window
id `properties:<key>`, `classicyDesktopIconPropertiesTarget`, Windows 98 SE's
General page text), and Finder renders one `ClassicyFilePropertiesWindow`
(`Finder/`) per sheet in its session-only `properties` (sanitize drops them and
their window records; a sheet follows its items through PathsMoved; choosing it
again focuses it). The empty desktop's Properties opens the Appearance panel on
its Desktop tab (`openClassicyAppAtTab`, `Tabs/useClassicySessionTab.ts`;
`APPEARANCE_MANAGER_DESKTOP_TAB`). `layout.files.unregisteredOpen: "openWith"`
turns Finder's last OpenFile route (a type only the Finder opens) into Finder's
session-only `openWith: { path, trust }`, shown as `ClassicyOpenWithDialog`,
whose OK (`ClassicyAppFinderOpenWithChoose`) routes through
`routeClassicyAppOpenFile` under the kept trust; the item's first command then
reads "Open With…" (`classicyFinderOpensWithDialog`). `layout.files.extensions:
"hideRegistered"` hides a registered type's extension wherever names show
(`useClassicyDisplayFileName`, `classicyDisplayFileName` in
`ClassicyFileNames.ts`, which takes the handler map: store-free), renames
keeping it, and Finder Preferences offers the check box (Finder's persisted
`hideFileExtensions`). A package's `fileTypeNames` (Windows 98's "File Folder",
"Text Document") name the types in the Kind column and the sheet's Type
(`fileTypeDisplayName(type, packageId?)`, `useClassicyFileTypeDisplayName`,
`src/Appearance/ClassicyFileTypeNames.ts`).

Cut, Copy, Paste and Paste Shortcut (5.28; item menus after Open and the verbs,
a Trash item's Cut alone, a folder window's Edit menu before Select All, the
white spaces, the desktop's `barMenu` and `whiteSpaceMenu`; Ctrl+X, Ctrl+C and
Ctrl+V through `ClassicyFileBrowser`'s `onClipboardCommand` and the desktop
hook's own document listener, never in a text field) fill and paste the file
clipboard, `File/ClassicyFileClipboard.ts` (`{ op: "cut" | "copy", paths,
storageKey }`, module state apart from the system clipboard,
`useClassicyFileClipboard`; Escape after a Cut, or text cut or copied in a
field, empties it). `classicyPasteItems` moves a Cut's items
(`moveClassicyFileSystemItems`, emptying it) or copies a Copy's
(`copyClassicyFileSystemItems` over `fs.copy`, a deep copy journaled as
`copy`, "Copy of <name>", "Copy (2) of <name>" where the name is taken, so it
never replaces) into the window's folder or the Desktop Folder, placed (the
first at the menu's point) and selected; `classicyPasteShortcuts` makes
shortcuts after a Copy. A cut item carries `classicyFileCut` on its
`ClassicyIcon` (`cut`), `ClassicyDesktopIcon` and list row container, which
only Windows 98 draws. `layout.transfer.activateDropWindow` (5.31) makes a drop
into an inactive Finder window focus it (`activateClassicyDropWindow`,
`ClassicyFileMove.ts`, from Finder's `onMoveItems`, which now gets the drop
target); the desktop's `moveDesktopItems` (`ClassicyDesktop`) transfers a
desktop file icon let go on a folder by the drop's effect
(`transferClassicyFileSystemItems`), then brings the folder's window forward
(`activateClassicyDropWindow`); its drop menu has no Help item.

### Finder Drag and Drop

Finder items (icon and list views) and the desktop's file icons drag as Mac OS
8 does: a 1-px dotted outline of the icon's opaque shape ∪ its label box
(`drawClassicyDragOutline`, canvas contour walk) follows the pointer in a
body-level ghost (`startClassicyFileDrag`, `ClassicyFileDrag.ts`; 4 px threshold,
Escape cancels, and so does losing the pointer stream: a window `blur`, a
`pointercancel` or the page turning hidden, watched by
`onClassicyPointerStreamLost` (`ClassicyPointerStreamLost.internal.ts`), which
the other pointer-following gestures use too; a window move or resize, a
split view's divider, a table's column resize (ended through
`@tanstack/react-table`'s own release, a position-less document `mouseup` or
`touchend`), the Control Strip's tab and Control-drag, sliders and icon drags
end where they are instead, as a release there would). Targets are hit-tested
with `elementsFromPoint` against
`data-classicy-drop-folder="<path>"` (folder/drive icons, list rows' name cells,
each file browser's root) and `data-classicy-drop-desktop` (the desktop root);
`.classicyWindow`, the menu bar, Control Strip, the taskbar (`.classicyTaskbar`)
and dialogs block. Folder targets get `.classicyFileDropTarget` (darkened
icon/row, framed window). An element marked `data-classicy-drop-activate`
(the taskbar's window buttons), found before the blocking check, takes no
drop: once the drag has rested on it 500 ms (`CLASSICY_DROP_ACTIVATE_DELAY_MS`)
it gets one non-bubbling `classicy:dropactivate`, the wait stopped by leaving
it or the drag ending.
While the pointer rests within a line step of a registered `ClassicyScrollArea`
viewport's edge, and that area holds a drop target, the area auto-scrolls a
line per press-repeat interval (120 ms) until its end
(`findClassicyFileDragAutoScroll`; WIG Ch.6 p.91, HIG7 p.274; every package:
the Mac OS Finder scrolled too, and nothing changes outside a drag); an
icon-view icon dropped in its own folder counts the scroll in its travel.

- `fs.move(path, toFolder)` does the move (refusals: `missing`, `not-a-folder`,
  `same-folder`, `into-itself`, `locked`, `exists`; journal op `"move"` with
  `to`). `moveClassicyFileSystemItems` (`ClassicyFileMove.ts`) wraps it:
  `ClassicyAppFinderPathsMoved { moves }` (Finder renames open paths, window
  records and folder views), desktop icon placement, and an alert for the first
  refusal.
- The desktop's files live in the invisible `Desktop Folder` on the startup disk
  (created on first drop). Finder windows pass `showInvisible={false}` to
  `ClassicyFileBrowser`, so it — like every `_invisible` entry — is hidden there
  (the header counts it as hidden); other browsers list invisibles dimmed. Finder mirrors it as desktop icons with appId
  `classicy-desktop-item:<path>`, `kind` `file`/`directory`, and `filePath`;
  `ClassicyDesktopIconAdd` with a `location` places the icon there without
  re-laying-out the desktop. `ClassicyDesktop` opens and moves them through the
  accessor.
- Desktop icons are laid out in the room windows open in
  (`classicyWindowRoom`: the desktop's own box, `classicyDesktopBox`, cut
  only where the page cannot be scrolled to it; never smaller than one
  cell, else the desktop's box; `.classicyDesktop` is their containing
  block and clips them), so an embedded desktop's icons start at its own
  right edge, a desktop below the fold of a page that scrolls lays them
  out as in view, and a desktop larger than a browser window that hides
  the rest keeps them in the part that shows; nothing depends on where
  the page is scrolled. When the desktop mounts, whenever its box resizes
  and whenever the browser window does, an icon whose middle the room does
  not show moves to the nearest free cell of its grid
  (`ClassicyDesktopIconBringIntoView`, `ClassicyDesktopIconReach.internal.ts`,
  `useClassicyDesktopIconsInView.internal.ts`; with no cell free it stays
  where it is, never on another's place), its stored location with it,
  so it stays there when the desktop grows back (window-core's draw-time
  hold, `holdClassicyDesktopIconLocation`, covers only the moment before).
- Dropped back in its own folder, an icon-view icon repositions by the pointer's
  travel (snapping when the arrangement is a grid).
- Which element a press below a list view's rows lands on (the list's own box, which fills the window) is a browser fact jsdom cannot show: `bin/check-list-view-marquee.ts --port <n> [--browser chromium|firefox]` drags from there and from beside a name in the `FileBrowser` list-view story under Platinum and System 7, and fails unless the rectangle draws and the rows are selected.
- A list-view row's drag carries the selection when the row is in it, else the
  row alone, read when the drag begins, not at the press: under
  `layout.selection.selectOn: "press"` (Windows 98) the table's own row handler,
  below the name cell's, selects at the press, so the drag carries what is
  drawn selected. The list passes `rowsDrag` to `ClassicyTable`, so
  `selection.dragRange` (a press dragged across rows selecting them,
  `startClassicyListRangeDrag`, `Utils/ClassicyListPressSelection.internal.ts`,
  which `ClassicyListBox` shares) never runs there; under
  `selection.modifiers: "windows"` a double-click opens every selected item
  (`openItemsFunc`).
- While the outline is shown the desktop root carries `data-classicy-drop`,
  Windows' drop effect under the pointer (`none` over nothing that takes the
  drop, else `move`, `copy` or `link`), under every package and read only by
  Windows 98's stylesheet (its drag pointers, keyed on `#classicyDesktop` and
  included last). The drop's effect reaches every callback
  (`onDrop(…, effect)`, `onMoveItems`, `onFileDrag`, `onMoveFilePaths`; a
  move unless the package says otherwise), and Finder transfers by it
  (`transferClassicyFileSystemItems`, `ClassicyFileCommands.internal.ts`:
  move, copy, or `linkClassicyFileSystemItems`' shortcuts). Windows 98's
  `layout.transfer` adds Explorer's rules: `secondaryButton: "menu"` (button
  2 drags too and ends in shell32's transfer menu, Move Here, Copy Here,
  Create Shortcut(s) Here, Cancel, through `useClassicyFileDropMenu`,
  `File/ClassicyFileDropMenu.ts`, the press's own item menu closed at the
  drag's start and the browser's `contextmenu` after the release
  swallowed), `copyModifier: "ctrl"` (Control at the release copies,
  Control and Shift make shortcuts, never read from the press; a Mac host's
  Control press moves), `autoScroll` (the WIG's velocity rule with
  shell32's `DAD_AutoScroll` figures, `ClassicyFileDragAutoScroll.internal.ts`,
  in place of the line-step band) and `desktopIconDrag: "outline"` (an
  application's, drive's or the Trash's desktop icon drags as an outline
  only the desktop takes, `canDrop`). The desktop's own `moveDesktopItems`
  passes the effect on (`transferClassicyFileSystemItems`), so a copy or link
  drop on a desktop folder is never carried out as a move.
- Absent `desktopIconDrag` (`live`: Platinum, System 7) such an icon itself
  follows the pointer: `ClassicyDesktopIcon` hears its moves and release on
  the document (capture phase) from the press to the release, Escape or a
  lost pointer stream, so a pointer that outruns it never leaves it
  floating; a real move with no button down (`isClassicyPressReleaseMissed`)
  ends it there, and it stores its place at most once a display frame, the
  latest (`createClassicyFrameThrottle`,
  `Desktop/ClassicyFrameThrottle.internal.ts`; the first move at once, the
  release flushing the last). `ClassicyDesktop` reads the icons through
  `useClassicyDesktopIconRoster` (`Desktop/useClassicyDesktopIconRoster.internal.ts`),
  which ignores places, so a moving icon does not draw the desktop, its
  applications and the menu bar again each frame; the desktop's keys read
  places from the store when they act.

### Trash

The Trash is a folder at the **root** of the tree (`CLASSICY_TRASH_PATH =
"Trash"`, beside the drives; `_system`, `_invisible`), created by
`ensureClassicyTrash` (Finder runs it on mount). `ClassicyTrash.ts` holds the
fs-only operations; `ClassicyFileMove.ts` the dispatching wrappers.

- **In:** `trashClassicyFileSystemItems` / `moveClassicyItemsToTrash` move items
  with `fs.move(path, "Trash", { name, metadata })`, recording `_trashed`,
  `_trashedFrom` (parent folder), `_trashedName` (when renumbered — clashes
  become "Plan 2.txt") and, for desktop items, `_trashedLocation` (icon spot).
  Locked items are refused with an alert. Routes: drag onto the Trash icon or
  a Trash window (`moveClassicyFileSystemItems` delegates for destination
  `"Trash"`), File ▸ Move To Trash **⌃⌫**, Delete/⌃⌫ in a file browser
  (`onDeleteItems`) or on the desktop (selected file/folder icons).
- **Out:** Restore (right-click an item in the Trash window via
  `ClassicyFileBrowser`'s `itemContextMenu`, or File ▸ Restore there) moves it
  back under its original name (`restoreClassicyTrashItems`; refuses
  `no-origin`/`exists`) and re-places desktop icons. Dragging an item out of
  the Trash clears its trash metadata.
- **Empty:** Special ▸ Empty Trash… (desktop and every Finder window, plus the
  Trash icon's contextual menu; dimmed while the Trash holds nothing, as 8.1
  dims it) → `ClassicyDesktopShowSystemDialog { dialog: "emptyTrash" }` →
  `ClassicyEmptyTrashAlert`, 8.1's caution alert ("The Trash contains 1
  item. It uses zero K of disk space. Are you sure you want to remove it
  permanently?"; "…724 items, which use 60.1 MB … remove these items
  permanently?"), counting every item in it, its folders' contents too
  (`classicyTrashItemCount`), drawn once the Trash's size is known
  (`classicyTrashSize`, `classicyFinderDiskSpace`: "zero K", "504K",
  "60.1 MB"); under Explorer's commands (`finder.commands` "windows",
  Windows 98) Windows 98 SE's Confirm File Delete box, Yes and No, counting
  the Recycle Bin's top-level items → `emptyClassicyTrash`, then, when it
  removed anything, `ClassicySoundPlayInterrupt ClassicyTrashEmpty` (an
  optional sprite: silent under Platinum and System 7).
  Special ▸ **Reset PRAM…** (`dialog: "resetPram"`) is the old "clear saved
  state and reload". `Desktop.systemDialog` and the refusal alerts'
  `Desktop.errorDialog` are stripped from persistence.
  Under the Mac packages (Platinum and System 7, not Windows 98, which shuts
  down from its Start menu) Special ends, after a divider, with **Restart**
  then **Shut Down** (Mac OS 8's order; no ellipsis, no shortcut), unless
  `ClassicyDesktop`'s `shutdownCommands={false}` removes them (an embedded
  desktop that must not reload). Each dispatches `ClassicyDesktopEndSession
  { end: "restart" | "shutDown" }` (the reducer records it only under a
  package with no taskbar, as `sessionEndRequest`/`sessionEndRequestId`,
  session-only); `ClassicyShutdownController` (mounted by `ClassicyDesktop`
  for the Mac packages) consumes it: it quits every program through its quit
  guard (`closeClassicySessionPrograms`, the same path Windows 98's shell
  session uses — an app with unsaved work asks, and Cancel stops the whole
  thing), then Restart replays the startup screen
  (`startClassicyFreshSession("restart")`) and Shut Down shows a dark "It is
  now safe to switch off your Macintosh." screen that a key or click powers
  back on from into a fresh startup.
- Finder owns the Trash desktop icon (`filePath: "Trash"`, full/empty art; a
  re-add refreshes `icon`). Finder's `ClassicyApp` passes
  `restoreWindowFocus={false}` so clicking the desktop doesn't raise a Finder
  window (the desktop is Finder's surface).
- **Its icon** (plan 0019-fb7 Part 5): every surface that draws the Trash
  folder (its window's title bar, a file browser's icon and list views)
  draws the **active** package's `trashFull`/`trashEmpty` art at render
  (`useClassicyTrashIcon`, `isClassicyTrashFolder`,
  `ClassicyTrashIcon.internal.ts`), not the stored `_icon`; only while no
  package has Trash art does it fall back to the stored `_icon`, else
  `iconImageByType`, as every entry does (`Finder.trashIconNoArt.test.tsx`). The stored
  `_icon` is the **default** package's `trashEmpty` from its base tree
  (`classicyStoredTrashIcon`, `ClassicyTrashStoredIcon.internal.ts`), so a
  package or theme switch never changes the saved tree;
  `ensureClassicyTrash(fs, icon = classicyStoredTrashIcon())` writes it on
  creation and heals a stored `_icon` that differs (an older build's art, the
  first package's) through `fs.setMetadata`, journaled only on change, and
  never to `""` (no default art registered yet: the heal waits). Finder runs
  it on every tree change (it is idempotent) and again when the default
  package registers its art after mount (`useClassicyStoredTrashIcon`). It
  was the one persisted asset URL that named the active package's art.

**Keyboard equivalents use Control (⌃) or Option (⌥), not Command** — the
browser keeps ⌘. `⌫`/`⌦` in a shortcut string mean Backspace/Delete.
