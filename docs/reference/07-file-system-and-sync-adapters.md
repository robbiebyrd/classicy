[Reference index](../AGENT-REFERENCE.md) · §7

## 7. File System & Sync Adapters

`ClassicyFileSystem` is a browser-local, localStorage-primary file system using
colon-separated paths (`Macintosh HD:Documents:note.txt`). Access it with the
`useClassicyFileSystem()` hook; mutate ONLY through its methods (`writeFile`,
`mkDir`, `rmDir`, `move`, `load`, `setMetadata`) — never touch `fs.fs` or entries
directly.

**Names are compared without case, and kept as typed**, as on HFS (Mac OS 8,
System 7) and FAT (Windows 95/98), under every package: `resolve`, `move`,
`writeFile`, `mkDir`, `rmDir` and `setMetadata` find `Macintosh
HD:Documents:Plan.txt` by `macintosh hd:documents:PLAN.TXT`, `move` refuses a
destination (or a new `name`) whose folder holds another entry of that name in
any case as `exists` (a change of case alone renames in place), `writeFile` of
a case-only twin replaces it under its stored name, `mkDir` keeps a folder
already there under another case, and the Trash numbers a case-only clash. An
exact spelling always wins, so a tree saved before this rule, which may hold
twins such as `Plan.txt` beside `plan.txt`, keeps each reachable by its own
name (another spelling finds the first in the folder's order). Journal
entries and returned paths spell every name as stored. `fs.storedPath(path)`
returns that spelling (or `undefined`), and `classicyFileSystemEntryKey(parent,
name)` the key a name is stored under in a folder object (exact first; only
entries, never `_` metadata, match without case).

All instances for one storage key share a single live tree: a mutation through
any of them is visible through every one, and is announced to
`subscribeClassicyFileSystem(storageKey, listener)` (snapshot:
`getClassicyFileSystemVersion(storageKey)`, a mutation counter). The hook
subscribes, so its component re-renders with a fresh `fs` on every change;
`useClassicyFileSystemAccessor()` returns a stable `() => fs` for event handlers
that shouldn't re-render. `System.Manager.Desktop.fsVersion`
(`ClassicyDesktopFileSystemVersionBump`) is only a reload token, for when the
*stored* tree is replaced behind the live one (adapter reconcile, Drive Setup).

`fs.move(path, toFolderPath, { name?, metadata? })` → `{ ok: true, path }` |
`{ ok: false, reason }` (`name` renames into the destination; `metadata` is
patched onto the entry in the same journaled move, `undefined` values removing
keys),
reason one of `missing`, `not-a-folder`, `same-folder`, `into-itself`, `locked`
(drive, `_system`, `_readOnly` item, or read-only source/target folder),
`exists` (never replaces). `renameClassicyFileSystemItem(fs, path, name,
dispatch)` renames in the item's own folder through `fs.move` (a change of
case alone included), dispatches `ClassicyAppFinderPathsMoved`, re-places a
Desktop Folder item's icon where it was, refuses an empty name, `:` or a
leading `_` as invalid and every `move` refusal in an alert, and returns the
new path; under `layout.files.names` "windows" a name holding one of `\ / : *
? " < > |` is refused in Windows 98's "Rename" box instead. The naming rules
are store-free in `ClassicyFileNames.ts`: `isClassicyValidFileName(name,
packageId?)` (Windows' nine characters refused under `files.names`
"windows", else `:` alone), `classicyFileNameRefusal(packageId?)` (Windows
98's text, else undefined), `CLASSICY_WINDOWS_FORBIDDEN_FILE_NAME_CHARACTERS`,
`CLASSICY_WINDOWS_FILE_NAME_REFUSAL`, and `classicyFirstFreeName(fs, folder,
base, { extension? })` / `classicyFirstFreeNameAmong(names, base, {
extension? })`, the first free of "base", "base (2)", "base (3)"… compared
without case, the extension after the number. `fs.copy(path, toFolderPath, {
name? })` → `{ ok: true, path }` | `{ ok: false, reason }` (Explorer's Copy
and Paste, §7 "Cut, Copy and Paste") copies deeply, the original kept: every
entry of the copy a new one created now (`_createdOn`), its other fields as
the original's (`_modifiedOn`, `_readOnly` and `_icon` included), the
entries a derived overlay generated left out, and the Trash's markers and a
placeholder's mark dropped (`CLASSICY_COPY_DROPPED_METADATA`); it keeps the
original's name, else, where the destination holds that name in any case,
takes Windows 95's "Copy of <name>", "Copy (2) of <name>"…
(`classicyFirstFreeCopyName(taken, name)`, shell32.dll's "Copy () of "
template; the WIG wrote "Copy 2 of Sample"), so it never replaces; `name`
names it instead. Reason one of `missing` (also an unusable `name`),
`not-a-folder`, `into-itself`, `locked` (a drive, `_system` or `_derived`
entry, or a read-only, system or derived destination: the Trash takes no
copy) and `exists` (a `name` taken). Journaled as one `copy` (§7
"Mirroring to a backend"). `moveClassicyFileSystemItems(fs, paths, destination,
dispatch, { desktopLocation?, desktopLocationFor? })` (`ClassicyFileMove.ts`) is the Finder's
wrapper: moves, dispatches `ClassicyAppFinderPathsMoved { moves: {from, to}[] }`
(Finder windows follow moved folders), places desktop icons, and shows an alert
for the first refusal; a desktop destination's icons go to `desktopLocation`,
stepping down, else where `desktopLocationFor(index)` puts each, asked as
each is placed (a Paste's next free cells), else the desktop is laid out
afresh. `copyClassicyFileSystemItems(fs, paths, destination, dispatch, {
desktopLocation?, desktopLocationFor? })` is its copy, the same options
placing the copies' desktop icons, dispatching nothing for the originals,
and returning the copies made. `desktopLocationFor(index, from)` is also
given the original's path, so a copy's icon can go where its original's
outline was let go (`classicyDesktopIconLocation(options, index, from)`,
exported, resolves the options for one icon). `activateClassicyDropWindow(target, dispatch)`
activates an inactive Finder window a drop landed in, under
`layout.transfer.activateDropWindow` (§8). A drop's effect (a copy or
shortcuts, under `layout.transfer`'s copy modifier and transfer menu, §8)
goes through `transferClassicyFileSystemItems(fs, paths, destination,
dispatch, effect = "move", options?)` (`File/ClassicyFileCommands.internal.ts`):
`"move"` is `moveClassicyFileSystemItems`, `"copy"`
`copyClassicyFileSystemItems`, and `"link"`
`linkClassicyFileSystemItems(fs, paths, destination, dispatch, options?)`, a
shortcut to each item in the tree and not in the Trash ("Shortcut to
<name>", "Shortcut (2) to <name>"), its desktop icon placed by the options
(else the first free cell) and the new icons selected; a folder that takes
no new item (the Trash, a read-only, system or derived folder) takes none,
Windows 98's offer of the desktop instead being asked
(`ClassicyAppFinderOfferDesktopShortcut`). Each returns what it
transferred, `{ from, to }[]`; Finder's drop handler uses it, as the
desktop's (`moveDesktopItems` in `ClassicyDesktop`, by the drop's effect) does.

**Trash** (`ClassicyTrash.ts`): a root-level folder `CLASSICY_TRASH_PATH`
(`"Trash"`), made by `ensureClassicyTrash(fs, icon?)` (Finder runs it on every
tree change; it journals nothing once the Trash exists with that icon). The
folder stores as its `_icon` the **default** package's (Platinum's)
`trashEmpty` art by default, never the active package's, so a package or
theme switch leaves the saved tree as it is; given a Trash whose stored
`_icon` differs (saved by an older build, or under another package), it
rewrites it through `fs.setMetadata`, never to `""` (with no default art
registered the stored icon is left until there is). Nothing draws that
`_icon`: the Trash window's title bar and a file browser's icon and list
views draw the **active** package's `trashFull` or `trashEmpty` art at render,
as the desktop's Trash icon does (3.7; before, the folder kept the art of the
package active when it was made). `trashClassicyFileSystemItems(fs,
paths, locations?)` records `_trashed`/`_trashedFrom`/`_trashedName`/
`_trashedLocation` and numbers clashing names; `restoreClassicyFileSystemItems`
puts items back (refusals add `no-origin`); `emptyClassicyTrash`;
`listClassicyTrashItems`, `isInClassicyTrash`, `isClassicyTrashItem`. Finder
wrappers with alerts and icon handling: `moveClassicyItemsToTrash(fs, paths,
dispatch, { confirmed?, trust? })`, `restoreClassicyTrashItems(fs, paths,
dispatch)`. A drop on the Trash routes through `moveClassicyFileSystemItems`.
Under `layout.finder.commands` "windows", while Finder is mounted
(`classicyDeleteConfirms()`), `moveClassicyItemsToTrash` moves nothing and
returns `[]`: it dispatches `ClassicyAppFinderConfirmDelete { paths }` under
`trust` (Finder's data `confirmDelete: { paths, trust }`, session-only), and
Finder shows Windows 98 SE's Confirm File Delete box
(`classicyDeleteConfirmation`), whose Yes calls it again with `confirmed`,
its follow-up dispatches under the request's trust, and whose No moves
nothing (`ClassicyAppFinderConfirmDeleteClose`), so every route asks: the
menus, the browsers' and the desktop's Delete and ⌃⌫, and a drop on the
Trash. Special menu:
`ClassicyDesktopShowSystemDialog { dialog: "emptyTrash" | "resetPram" | null }`
(`Desktop.systemDialog`, never persisted, like the refusal alerts'
`Desktop.errorDialog`); `classicySpecialMenuItems(dispatch, idPrefix, {
trashEmpty?, trashName? }?)` (the third argument optional: called as 3.7 calls it,
`(dispatch, idPrefix)`, Empty Trash… is live; a string there is taken as
`trashName`, as 3.8 called it) and `ClassicyEmptyTrashAlert`
(`{ itemCount, size?, onEmpty, onClose }`: without `size`, as 3.7 rendered
it, the text names no disk space, "The Trash contains 2 items. Are you sure
you want to remove these items permanently?"; with `itemCount` 0 it draws
nothing and calls `onClose` at once) are the shared pieces, The same
action opens the Windows shell's own dialogs, `"shutDown"`, `"run"` and
`"logOff"` (`ClassicyShellSystemDialog`, `CLASSICY_SHELL_SYSTEM_DIALOGS`,
`isClassicyShellSystemDialog`; plan 0020-w98 E2), but only while the active
package's layout declares `taskbar` (§8, "Layout declarations"): under any
other layout they are unknown values and close the dialog, as before.
`SYSTEM_DIALOG_WINDOW_IDS` names each dialog's window (`shut_down`, `run`,
`log_off`). Finder's open also records each document it opens (a file it
routes to an app or opens itself, a legacy QuickTime document; a trusted
open only; never a program, a folder or a refused file) in the session's
recent documents (`ClassicyRecentDocuments.internal.ts`: most recent first,
once, at most 15, store-free and never persisted, a move renaming them),
which the Windows shell's Start ▸ Documents lists (§4.7, `ClassicyTaskbar`).
each naming the Trash as the package shows it (`useClassicyTrashName`,
Windows 98's "Recycle Bin", §8 "Desktop icon overrides"). Under
`layout.finder.commands` "windows" the alert is Windows 98 SE's own
confirmation (`classicyEmptyTrashConfirmation(itemCount, only?)`,
shell32.dll's strings): one file "Confirm File Delete" / "Are you sure you
want to delete '<name>'?", one folder "Confirm Folder Delete" / "Are you
sure you want to remove the folder '<name>' and all its contents?", more
"Confirm Multiple File Delete" / "Are you sure you want to delete these
<n> items?", Yes (the default) and No, the lone item's original name read
through the file system accessor; an empty Recycle Bin gets the note "The
Recycle Bin is empty.", since Windows dimmed the command instead and the
desktop renders the alert whenever it is asked for. Elsewhere it is worded
as Mac OS 8 wrote it. Once the
alert's OK removes something, the desktop plays `ClassicyTrashEmpty`
(`ClassicySoundPlayInterrupt`), an optional sprite (§10): Windows 98's pack
plays its Empty Recycle Bin sound, and a pack without it, Platinum's and
System 7's, plays nothing. Empty
Trash… is dimmed while the Trash holds nothing (the Special menu's and the
Trash icon's contextual one), as Mac OS 8.1 dims it, and the alert is 8.1's
caution alert, with no second line: "The Trash contains 1 item. It uses
zero K of disk space. Are you sure you want to remove it permanently?", or
"The Trash contains 724 items, which use 60.1 MB of disk space. Are you
sure you want to remove these items permanently?" (Infinite Mac). It counts
every item in the Trash, its folders' contents included, as 8.1 does
(`classicyTrashItemCount`: a trashed folder of 723 items is 724, an empty
folder 1). The disk space is the Trash's files' total (`classicyTrashSize`,
a server's size waited for `CLASSICY_TRASH_SIZE_WAIT_MS`, 1 s, else counted
as nothing) in the Finder's format (`classicyFinderDiskSpace`: "zero K",
whole K to a megabyte, "504K", then "60.1 MB", as 8.1 wrote them); the
alert is drawn once that total is known. A
dispatched `emptyTrash` with nothing in the Trash closes again and draws
nothing. `ClassicyDesktopShowErrorDialog { title?, message, finder? }`:
`finder: true` marks one of the Finder's own alerts (its refusals, its alias
alerts), which opens where the package's Finder opens them; without it the
alert is an application's, at the alert position.

### Entry format

An entry is a plain object: underscore-prefixed keys are metadata
(`ClassicyFileSystemEntryMetadata`), non-underscore keys are children.
`_type` is required; everything else optional:

| Field | Type | Meaning |
|---|---|---|
| `_type` * | `ClassicyFileSystemEntryFileType` | one of `file, shortcut, app_shortcut, extension, drive, directory, text_file, markdown, pdf, image, video, audio, stack, file_shortcut` |
| `_mimeType` | `string` | MIME type |
| `_creator` / `_format` | `string` | select the opening application for the file |
| `_label` / `_comments` | `string` | standard Mac metadata fields |
| `_url` | `string` | URL to fetch content from; also the target of a `shortcut` |
| `_openIn` | `"classicy" \| "browser" \| "browser-new"` | how a shortcut's `_url` opens (absent = `"classicy"`, the in-desktop WebViewer window) |
| `_targetPath` | `string` | for a `file_shortcut`, the path of the entry it opens, as stored when it was made; a target moved, renamed or trashed since leaves it pointing at nothing (see "File shortcuts" below) |
| `_data` | `unknown` | file contents; a string read via `resolveFileSystemEntrySource` is gzip+base64url bytes and takes precedence over `_url` |
| `_icon` / `_badge` | `string` / `ReactNode` | icon URL / badge overlay |
| `_createdOn` / `_modifiedOn` | `Date` | timestamps, both on Classicy's clock running: `writeFile` stamps `_createdOn` (unless its metadata gives one) and SimpleText's save `_modifiedOn` from the clock the store registers, the stored `DateAndTime.dateTime` plus the real time since it was written (frozen while paused or held at a bound), as the menu bar's clock runs it, with or without a desktop (the real time with no store loaded) |
| `_readOnly` / `_nameLocked` / `_trashed` / `_system` / `_invisible` | `boolean` | content locked / name locked / in Trash / system file / hidden |
| `_derived` | `boolean` | generated by a derived-folder overlay (Applications, Extensions, Control Strip Modules); dropped when the overlay is rebuilt |
| `_placeholder` | `boolean` | a seeded stand-in in a derived folder that gives way to the app or module of its name while it is exactly as seeded (Platinum's invisible SimpleText and Calculator in Applications; unmarked ones from older builds are recognized by their exact seeded shape). Once edited (a `_modifiedOn`, other `_data`, any other key changed) it is the user's file. Any other entry, a user's file included, keeps its name, and the app is listed beside it as "<own name> (<id>)", numbered ("… 2") when that name is taken too. "Exactly as seeded" means Platinum's stand-in, every key and value (`CLASSICY_SEEDED_PLACEHOLDER`, in the internal `ClassicyDerivedFolderPlaceholders.internal.ts`): a host-marked `_placeholder` of any other shape is kept like a user's file, and the app is suffixed. A host tree merged over `Applications:SimpleText` or `Calculator` inherits the marker, so it gives way only while it equals the seed. A placeholder that gives way is consumed, not shadowed (K-R13 m2): the derived entry replaces it in the live tree and is never persisted, so after the first write the stored folder no longer holds it, and the marker and the legacy-shape check matter only on a tree's first build. A package that renames SimpleText shows no SimpleText placeholder either, and one that names an app "Calculator" consumes that placeholder the same way; both are invisible, so nothing visible is lost. See §8, "App display overrides" |
| `_versions` | `ClassicyFileSystemEntry[]` | prior versions |

Content helpers: `useResolvedMediaSource(url, data, mimeType)` turns an
entry's `_url`/`_data` into a src usable by `<img>`/`<video>` (decompresses
`_data` into an object URL, revoked on unmount);
`resolveFileSystemEntrySource` is the non-hook equivalent;
`compressToBase64` / `decompressFromBase64` produce/consume the `_data`
format. Seed-tree helpers for the provider's `defaultFileSystem` prop:
`DefaultFSContent` (the stock tree) and `mergeClassicyFileSystemEntries`.
A live tree is seeded from a deep copy of its default tree, so neither
`DefaultFSContent` nor a host's `defaultFileSystem` is ever changed by edits.
`getClassicySharedFileSystem(storageKey? = "classicyStorage", separator?)`
(`ClassicyFileSystem.ts`) is a store-free reader of the live tree already
shared under a key, `undefined` while no instance has read one; it never
seeds, reloads or persists a tree (Finder's reducer resolves a file
shortcut's target through it).

### Property sheets

Explorer's Properties (WIG Ch.2 "Putting Theory into Practice", pp.12-13;
Ch.5 "Properties", p.51; App. B Table B.2, p.358; the audit's 2.2, 5.27 and
B.10), reached from Finder's and the desktop's menus, Alt+Enter and an Alt
double-click under `layout.finder.commands` "windows" (§8): Finder renders
one `ClassicyFilePropertiesWindow` (`src/SystemFolder/Finder/`) for each
sheet in its data's `properties` (session-only: `sanitizeStateForPersistence`
drops it and every `properties:` window record, as Windows reopens no sheet
after a restart), opened by `ClassicyAppFinderPropertiesOpen { paths }` (an
item, or a multiple selection) or `{ appId }` (an application's desktop
icon), which brings the sheet forward when it is open (`focusWindow`) rather
than opening a second, and closed by `ClassicyAppFinderPropertiesClose { key }`,
which drops its window record too, so the next opens where Windows opens
one. A sheet follows its items when they move or are renamed (Finder's
`ClassicyAppFinderPathsMoved`, its window record moving with it).

| Export (`File/ClassicyFileProperties.ts`, store-free) | What it does |
| --- | --- |
| `classicyPropertiesKey(target)` | a sheet's key: one path, several sorted paths joined by `::` (an empty name no path holds), or `:` and an app id (a leading separator no path has) |
| `classicyPropertiesWindowId(key)`, `isClassicyPropertiesWindowId(id)` | `properties:<key>`, the sheet's window id |
| `classicyPropertiesOpenAction(target)` | the action that opens or focuses `target`'s sheet |
| `classicyDesktopIconPropertiesTarget(icons, selectedIds, iconId)` | what Properties on a desktop icon describes: the selection's items when the icon is in it, else the icon's item (a Desktop Folder item, a drive, the Trash) or application, else nothing (a host's URL shortcut) |
| `classicyFormatPropertiesDate(value)` | Windows 98's General page date, "Wednesday, November 25, 2026 1:04:05 PM", in the page's time zone; `(unknown)` for none |
| `classicyFormatByteSize(bytes)`, `classicyPropertiesSize(bytes)` | shlwapi's StrFormatByteSize, three significant digits truncated ("1.23KB", "12.3KB", "123KB"), and the Size row, "1.23KB (1,263 bytes)" (shell32.dll's "%1 (%2 bytes), %3 bytes used", whose space used on disk has no Classicy clusters) |
| `classicyCountFolderContents(entry)` | a folder's files and folders all the way down, for "Contains:" ("%1 Files, %2 Folders") |
| `classicyPropertiesAttributesEditable(entry)` | whether Read-only and Hidden may be written: no drive, system or derived entry |
| the strings | `CLASSICY_PROPERTIES_TITLE`, `classicyPropertiesCaption` ("<name> Properties"), `classicyPropertiesMultipleName` ("<first>, ..."), `CLASSICY_PROPERTIES_MULTIPLE_TYPES`, `classicyPropertiesAllOfType`, `classicyPropertiesAllIn`, `CLASSICY_PROPERTIES_VARIOUS_FOLDERS`, `classicyPropertiesCount`, `CLASSICY_PROPERTIES_UNKNOWN`: shell32.dll's |

`ClassicyFilePropertiesWindow` (`appId` *, `fs` *, `paths?` or `targetAppId?`,
`index?` (its cascade place), `trashIcon?`, `className?`, `style?`) is a
modeless window titled "<name> Properties" with no Minimize or Maximize
(Ch.8 "Property Sheets", p.145; `collapsable`, `zoomable` and `resizable`
off), its pageview path `/Finder/properties` (`classicyWindowPagePath`: its
id holds a path), and a tab strip with Windows 98 SE's General page
(shell32.dll's dialogs): a file's icon and name (an edit field when it may
be renamed, `classicyCanRename`; renamed through
`renameClassicyFileSystemItem`, whose refusals it shows, a hidden extension
kept), Type (the package's `fileTypeNames`), Location, Size, Created,
Modified and the Read-only (R) and Hidden (d) attributes (`_readOnly`,
`_invisible`); a folder's Contains and no Modified, as shell32's folder page
has none; a drive's label, Type and "Used space:" (its items' sizes summed all the way down, as a folder's Size is, `calculateSizeDir`); the Trash's folder page
with nothing editable; a multiple selection's "%1 Files, %2 Folders", "All
of type …" or "Multiple Types", "All in …" or "Various Folders", their size
and the attributes, a mixed one drawn mixed (`ClassicyCheckbox`'s `mixed`)
and written only when changed; an application's icon, display name and Type
"Application". OK applies and closes, Cancel (and Escape) closes, Apply
(access key A) applies and stays, dimmed until something changes; writes
go through `fs.setMetadata`. Windows 98's MS-DOS name, Accessed, Archive and
System attributes, a drive's file system, free space, capacity and Disk
Cleanup, a shortcut's Shortcut tab and the Recycle Bin's settings have no
Classicy data and are not shown; an item that is gone closes its sheet.

`openClassicyAppAtTab(dispatch, appId, key, index)`
(`Tabs/useClassicySessionTab.ts`): opens a closed app on the tab `index` of
its remembering strip `key` (the session's remembered tab set first), or
brings an open one forward as it stands; false, opening nothing, for an app
not loaded. The desktop's Display Properties is
`openClassicyAppAtTab(dispatch, APPEARANCE_MANAGER_APP_ID,
APPEARANCE_MANAGER_TABS_KEY, APPEARANCE_MANAGER_DESKTOP_TAB)`.

### File shortcuts

A `file_shortcut` entry (`ClassicyFileSystemEntryFileType.FileShortcut`)
is Windows' shortcut to a file, folder or drive (WIG Ch.10 "Registering
Commands", pp.200-201, and "System Naming Conventions", p.210; Windows 98
SE's Create Shortcut, its names and its message boxes as shell32.dll holds
them). `_targetPath` names what it opens; `_icon` is its target's icon as
stored when it was made (the target's own `_icon`, else the core's icon for
its type, which every icon surface draws as the active package's; for an
entry a derived folder lists for an application, that app's record icon,
never the display icon the folder draws it by), and `_creator` the app of a
shortcut to an application's entry. `ClassicyFileShortcut.ts` (public):

| Export | Use |
|---|---|
| `createClassicyFileShortcut(fs, targetPath, folder, { path?, appIcon? })` | writes a shortcut to the entry at `targetPath` in `folder` (a write, journaled and persisted), named `classicyFileShortcutPath(fs, targetPath, folder)` unless `path` gives one; a shortcut to a shortcut is a copy of it, pointing where it points (Windows 98 makes no shortcut to a shortcut: "You cannot create a shortcut to another shortcut. Either copy the shortcut…"); `undefined` when the target is gone or the write was refused |
| `classicyShortcutName(name, n?)` / `classicyFirstFreeShortcutName(fs, folder, name)` | "Shortcut to <name>", "Shortcut (2) to <name>"… (shell32.dll's "Shortcut () to %s.lnk"), the first free one compared without case |
| `resolveClassicyFileShortcut(fs, shortcut)` | `{ found: true, path, entry }` for the target, following a shortcut to a shortcut (up to sixteen, never in a circle), or `{ found: false, path }` with the path that is missing |
| `isClassicyFileShortcut(entry)` | `_type === "file_shortcut"` |
| `classicyShortcutProblem(targetPath, packageId?)` | the box for a target that is gone: Windows 98 SE's `{ title: "Problem with Shortcut", message: "The file or folder '<target>' that this shortcut refers to cannot be found." }` under `layout.finder.commands` "windows", else `{ message: CLASSICY_SHORTCUT_MISSING_ORIGINAL }` ("The original item for this shortcut could not be found.", the core's text for a URL shortcut with no URL) |
| `CLASSICY_SHORTCUT_TITLE`, `CLASSICY_SHORTCUT_PROBLEM_TITLE`, `CLASSICY_SHORTCUT_DESKTOP_OFFER`, `classicyShortcutMissingMessage(path)` | shell32.dll's "Shortcut", "Problem with Shortcut", "Windows cannot create a shortcut here.\nDo you want the shortcut to be placed on the desktop instead?" and the missing-target text |

Opening one (Finder's `ClassicyAppFinderOpenFile` with the shortcut as
`file`, as a double-click in either view or on the desktop sends it) opens
its target under every package, read from the live tree, as a double-click
on the target would and under the trust the open arrived with: a folder or
drive through `ClassicyAppFinderOpenFolder`, anything else through the same
OpenFile case, each checked as a dispatch of its type would be
(`checkClassicyActionTrust`), so a script's open of a shortcut reaches no
route its open of the target could not. A missing target opens the
`_creator` app when it is loaded (the Applications folder renames an entry
with the package), else sets `Desktop.errorDialog` to
`classicyShortcutProblem` (Windows 98's search for the nearest match has no
Classicy counterpart). Under `layout.finder.commands` "windows" Create
Shortcut makes them (§8 `finder.commands`): beside each item; for one whose
folder takes no new item (`classicyCanMakeItemIn`: a drive at the root of
the tree, the Trash, an item of a derived, read-only or system folder)
`ClassicyAppFinderOfferDesktopShortcut { paths }` (Finder's data
`desktopShortcutOffer`, session-only), and Finder shows Windows 98 SE's
"Shortcut" box (Yes, No), whose Yes makes them in the Desktop Folder. A
drop on a shortcut to a folder moves nothing into it.

### Cut, Copy and Paste

Explorer's command transfers of files (WIG Ch.5 "Command Method",
pp.59-61, "Command Method Transfers", p.66; Windows 98 SE's menus and
names, shell32.dll; the remaining chapters' audit's 5.28), under
`layout.finder.commands` "windows" (§8; the menus they sit in are listed
there). The file clipboard, `File/ClassicyFileClipboard.ts` (public), holds
what Cut and Copy took, in the page and apart from the system clipboard,
which holds no Classicy file:

| Export | Use |
|---|---|
| `setClassicyFileClipboard(op, paths, storageKey?)` / `getClassicyFileClipboard()` / `clearClassicyFileClipboard()` | fill it (`op` `"cut"` or `"copy"`, the paths without repeats, of the tree under `storageKey`, Finder's `"classicyStorage"` by default; no paths empties it) and read or empty it (`{ op, paths, storageKey }`, frozen, or null) |
| `subscribeClassicyFileClipboard(listener)` / `useClassicyFileClipboard()` | be told of each change; the contents, live |
| `isClassicyFileCut(path, storageKey?)` / `useClassicyFileCutPaths(storageKey?)` / `useClassicyFileCut(path?, storageKey?)` | whether an item is cut and waiting for a Paste; the cut items' paths, live (empty unless a Cut of that tree is held); one item's, live |
| `classicyFileClipboardKey(e)` | `"cut"`, `"copy"` or `"paste"` for Ctrl+X, Ctrl+C or Ctrl+V (matched as the package matches ⌘, `shortcutMatchesEvent`: ⌘ or Ctrl on Mac OS, Ctrl alone under `layout.keyboard.command` "ctrl"), no Shift or Alt; else undefined |

While it holds a Cut, Escape pressed in a folder view
(`.classicyFileBrowserFill`), on a desktop icon, on the desktop or on the
page, outside a text field and not taken by anything first (a shown menu, a
dialog, a gesture), empties it, as Explorer cancels a Cut; and text cut or
copied in a field (the browser's `cut` and `copy` events) empties it, one
clipboard as Windows keeps one. The commands (`File/ClassicyFileCommands.internal.ts`,
Finder's and `useClassicyDesktopCommands`'s):

- **Cut** (`classicyCutItems`) and **Copy** (`classicyCopyItems`) fill the
  clipboard with the items that may be (`classicyCanCut`: what `fs.move`
  could move, no drive, system, read-only or derived entry, nor an item of a
  read-only folder, a Trash item included; `classicyCanCopy`: no drive,
  system or derived entry, nor anything in the Trash), replacing it; none
  leaves it as it was. A cut item is drawn cut until a Paste, another Cut or
  Copy, or Escape: `classicyFileCut` on its `ClassicyIcon` (`cut`), its
  `ClassicyDesktopIcon` and its list row's container
  (`.classicyFileBrowserViewTableRowContainer`), which only Windows 98's
  stylesheet draws (WIG p.66's "checkerboard dither": the icon blended with
  the Window color, on the desktop with the Background, a list row's icon
  faded to half); a Copy draws nothing (p.66: "The Copy command requires no
  special feedback").
- **Paste** (`classicyPasteItems(fs, destination, dispatch, { commands?,
  at? })`) puts the clipboard's items still in the tree into a folder
  window's folder or the desktop's Desktop Folder (made on first use):
  moved for a Cut (`moveClassicyFileSystemItems`, the clipboard emptied once
  something moved; a Cut pasted into its own folder moves nothing and stays),
  copied for a Copy (`copyClassicyFileSystemItems`, "Copy of <name>" where
  the name is taken; the clipboard kept, so pastes repeat). The pasted
  items become the selection: in the window, placed through `commands`
  (`place`, the first at the white-space menu's point `at`, the rest each to
  a free cell of its own) and selected (`select`); on the desktop at `at`
  (stepping down) or each in the next free cell
  (`classicyNextFreeDesktopIconLocation`), then selected
  (`ClassicyDesktopIconSelectBox`). Nothing is pasted into a folder that
  takes no new item (`classicyCanMakeItemIn`: the Trash, a read-only, system
  or derived folder) or from another tree's clipboard; refusals are told in
  an alert, as a drag's are.
- **Paste Shortcut** (`classicyPasteShortcuts`, same arguments), after a
  Copy only: a shortcut to each copied item ("Shortcut to <name>", "File
  shortcuts" above) where a Paste would put it, placed and selected; the
  clipboard is kept.
- `classicyCanPaste(fs, folder, { shortcut? })` says whether Paste (or Paste
  Shortcut) would take anything, `folder` undefined for the desktop; the
  menus dim the items by it.

Windows 98 SE asked "Confirm File Replace" ("This folder already contains a
file named '%2'. Would you like to replace the existing file…", shell32.dll)
for a copy into another folder holding the name, and named the copy "Copy of
<name>" only in its own folder; Classicy names it so wherever the name is
taken, never replacing anything, as its moves refuse a clash rather than
replace. Its Edit menu's Undo Ctrl+Z (shell32.dll's "&Undo", which undid a
copy as "Copy of %s") has no Classicy counterpart (no file undo), and its
Invert Selection is a selection command no item here builds.

Browse UI: `ClassicyFileBrowser` (`fs` *, `path` *, `appId` *,
`display? ("icons"|"list")` — switching it keeps the selection, the view
shown next selecting the same items, as Mac OS 8.1's View ▸ as List and as
Icons did, `onSelectionChange?(paths)` — the selected items' paths whenever
they change, in either view, an item that left the folder (moved, trashed,
renamed, removed) dropped from the selection of either view (each Finder
window publishes them for Find File's "in the Finder selection", §11),
`onSelectionTouch?(paths)` — the selection, when a click on the item
already selected alone leaves it as it was (the Finder makes that window's
selection the Finder selection again), `selectedPaths?` — controlled
selection, list view only: while the list shows it, it is the browser's
selection (`selectedPaths()`), and a switch to the icon view carries it,
`dirOnClickFunc?(path, origin?)`,
`fileOnClickFunc?(path, origin?)` — the opened item's zoom origin, when it
has a box, for a window it opens (§4.1, "Zoom rectangles"),
`openItemsFunc?(paths)` — every selected item's path when a double-click
opens the whole selection (either view, under
`layout.selection.modifiers: "windows"`, and Return on a selected icon, as
Explorer opens its selection; Finder opens each; omitted, a double-click
opens its own item),
`onMoveItems?(paths, destination, outlineTopLeft, target?, effect?)`
(`target`: the drop target itself, its marked `element` included, which
Finder hands to `activateClassicyDropWindow`; `effect`: the drop's
`ClassicyFileDropEffect`, `"move"` unless the package's `layout.transfer`
made it `"copy"` or `"link"` (§8), the two also called for a drop in the
items' own folder, which then makes the copy or shortcut there; Finder
transfers by it, `transferClassicyFileSystemItems`),
`showInvisible? (true)` — list `_invisible` entries (Finder passes false),
`onDeleteItems?(paths)` — Delete/⌃⌫ with a selection,
`itemContextMenu?(path, selectedPaths) → ClassicyMenuItem[] | undefined` —
right-click on an item, `backgroundContextMenu?(at) → ClassicyMenuItem[] |
undefined` — a right-click on the view's white space (no item, no column
titles), given the client point (Finder's Explorer menu under
`layout.finder.commands` "windows"), `commandsRef?` —
`ClassicyFileBrowserCommands`: `selectedPaths()`, and for Explorer's
commands `select(paths)` (the selection, alone), `rename(path)` (the name
edited in place, in either view), `place(path, at?)` (where a new item's
icon goes in the icon view: the client point, else the first free cell;
call it before making the item), `arrange(key)` (Arrange Icons, `"name" |
"kind" | "size" | "modified"`: the icon view laid out once in that order,
the list view sorted by that column), `lineUp()` (Line Up Icons, each icon
to its nearest free cell, `classicyLineUpIconPlaces`) and `display()`; each
of `select` and `rename` waits for an item not listed yet, so a caller may
ask right after making it, `selectionApiRef?` — `{ selectAll }`, either view
(the list view's also `select` and `sortBy`, `ClassicyTable`'s),
`onRenameItem?(path, name) → newPath | undefined` — a rename committed in
either view (the icon view's slow click; `rename`; F2 in the list view under
`layout.fileBrowser.keys: "windows"`, as the icon view's), the list view's
field `classicyFileBrowserViewTableRename` in the name cell (structure in the
base sheet, the look the package's: Windows 98's list view edit control);
under `layout.files.extensions: "hideRegistered"` every view's field (and
label) shows the name without a registered type's extension and puts it
back on the name it reports (`useClassicyDisplayFileName`, §8), and the list
view's Kind column names types the package's way (`fileTypeNames`,
`useClassicyFileTypeDisplayName`);
`onPropertiesItems?(paths)` — Explorer's Properties from the keyboard and
the mouse (WIG App. B Table B.2, p.358; Ch.5 "View Shortcuts", p.47):
Alt+Enter (⌥↩) in the view calls it with the selection's paths (none when
nothing is selected; Finder then shows the folder's own sheet), an Alt
double-click on an icon or anywhere along a list row with the selection
holding the item (else the item alone), in place of opening it, both
defaults prevented; Finder passes it under `layout.finder.commands`
"windows", and without it Alt+Enter and an Alt double-click do what Enter
and a double-click do;
`onClipboardCommand?(command, paths)` — Explorer's Ctrl+X, Ctrl+C and
Ctrl+V in the view (WIG Ch.5 "Shortcut Keys for Transfer Operations",
pp.67-68; `classicyFileClipboardKey`): called with `"cut"`, `"copy"` or
`"paste"` and the selection's paths (none when nothing is selected), the
key's default prevented, never in a text field (a name being edited keeps
the browser's own); Finder passes it under `layout.finder.commands`
"windows" (§7 "Cut, Copy and Paste"), and without it the keys are not the
browser's. Either view draws an item cut and waiting for a Paste with
`classicyFileCut` whatever the prop (`useClassicyFileCutPaths`, the
browser's `fs.storageKey`);
`selectedPaths?` / `onSelectionChange?` — the list view's
selection, which its selection rectangle (`layout.fileBrowser.regionSelect`)
selects through, the browser holding it when no `selectedPaths` is given,
`reveal?: { paths, key }` — select those items, alone, whenever `key`
changes, in the view shown (its own selection, set as the selection
rectangle sets it: the icon view's, or the list's table through `select`),
and scroll the first into view once drawn: the Finder's reveal for Find
File's Open Enclosing Folder; clicks and keys then change the selection by
the view's usual rules), with
`ClassicyFileBrowserViewIcons` (its own `openItemsFunc?` and
`onSelectionChange?(paths)`, the selection in the view's order in the commit
that draws it) / `ClassicyFileBrowserViewTable` as the
individual views. With `onMoveItems`, items drag as Mac OS 8 Finder items: a
dotted outline (icon shape ∪ label box) follows the pointer; let go on a folder
or drive (`destination {kind:"folder", path}`) or the desktop (`{kind:"desktop"}`)
the callback moves them. A list-view row's drag carries the selection when the
row is in it, else the row alone, read when the drag begins (the pointer past
the threshold), so under `layout.selection.selectOn: "press"` it carries what
the press selected; its rows passing `rowsDrag` to the table, a press dragged
across them selects no range.

**Icon view selection** (`ClassicyFileBrowserViewIcons`, the Finder's icon
windows): one selection for the view's icons, kept by the view
(`ClassicyIcon`'s controlled `selected`), as Mac OS 8's Finder kept it (HIG7
"Selecting", pp.288-291), under every package: a click selects one icon, a
click on empty space deselects, Shift-, ⌘- or Control-click adds an icon or
takes it out (the Finder's icons are discrete objects: a discontinuous
selection); an arrow key selects the nearest icon its way (the desktop's 45°
sector, `nearestIconInDirection`) and focuses it, an arrow with nothing
selected the first; typing selects the first icon, alphabetically, whose name
starts with the keys typed within a second (`CLASSICY_FILE_BROWSER_TYPEAHEAD_MS`);
a press on empty space focuses the view and, dragged, draws the selection
rectangle (`classicyFileBrowserSelect`, the desktop's dotted outline in the
base sheet, `aria-hidden`), selecting the icons it touches, added to the
selection with Shift, ⌘ or Control; a click on a selected icon's name that
no second click follows within `CLASSICY_FILE_BROWSER_RENAME_DELAY_MS` (500
ms, the double-click time) opens the name for renaming (with `onRenameItem`;
not a drive, a `_system`, `_readOnly` or derived item, or one in a read-only
folder), the renamed icon staying where it was; Edit ▸ Select All selects
every icon. Under `layout.fileBrowser.keys: "windows"` (Windows 98) the
modified clicks, the rectangle's modifiers, the paging keys and a repeated
letter follow Explorer instead, Shift's range being the icons in the
rectangle the anchor's icon and the item span (comctl32's icon view), and F2
renames (§8, "Layout declarations"). The view reports its selection, in the
view's order, through `onSelectionChange` in the commit that draws it, so
`ClassicyFileBrowser`'s `commandsRef.selectedPaths()`, its Delete key and its
item menus read the view's state, not the DOM. Windows 98's layout adds, each
behind its key (§8): a press selects (`selection.selectOn: "press"`: an
unselected icon or any modified press at once, a plain press on a selected
icon leaving its click to reset the selection to it, a double-click's second
press nothing); button 2 selects an unselected icon alone, keeps a selection
it lands in, and on empty space clears it and draws the rectangle
(`selection.secondaryButton: "select"`); a drag of a selected icon carries
the whole selection, outlining each, let go in its own folder moving every
selected icon as far (`fileBrowser.iconSelection: "view"`); the rectangle
scrolls the window toward an edge the pointer is near or past, and the list
view takes one too (`fileBrowser.regionSelect`); Space selects the keyboard's
icon (Control-Space toggles it), Return alone opens, and the holder is a
`role="listbox"` `aria-multiselectable` of `role="option"` icons
(`selection.keyboard: "windows"`); one icon is the view's Tab stop
(`selection.iconNavigation: "roving"`); a double-click or Return on a
selected icon hands the whole selection to `openItemsFunc`
(`selection.modifiers: "windows"`); Escape mid-rectangle puts back the
selection the press found (`input.escapeCancels`). The rules are pure
functions in `ClassicyFileBrowserIconSelection.ts`
(`classicyIconClickSelection`, `classicyIconInDirection`, `classicyIconPage`,
`classicyIconTypeahead`, `classicyIconRange`, `classicyIconRectRange`,
`classicyIconMarqueeSelection`, `classicyRectsIntersect`; the readers
`classicyIconViewDragsSelection` and `classicyFileBrowserRegionSelect`); the
rectangle itself, both views', is `startClassicyFileBrowserMarquee`
(`File/ClassicyFileBrowserMarquee.internal.ts`, with the pure
`classicyFileBrowserMarqueeScroll`).
Finder's item menus (an icon or a list row) hold Move To Trash or, in the
Trash, Restore (none deeper in it), with no default item, as Mac OS 8's
Finder set none (HIGOS8 "Contextual Menus", pp.94-95: "you should not set a
default item"), and a desktop file or folder icon has none. Under
`layout.finder.commands: "windows"` (Windows 98; §8) every one of them, a
desktop file or folder icon's included (stored with the icon,
`ClassicyDesktopIconAdd { contextMenu }`, and taken away again by a re-add
with `contextMenu: null` once the package offers none), leads with Open, the
default item (`isDefault`), the command a double-click runs, as Windows'
icon pop-up menus do (WIG Ch.7 "Icon Pop-up Menus", pp.102-103). Under the
same key the menus are Windows 98 SE Explorer's (shell32.dll's menus and
letters; the remaining chapters' audit's 1.21, 5.23, 5.39, 5.40, 10.3, 9.3
and A.4; this supersedes lane 2's decision to keep the Mac's commands
alone): an item's menu is Open (bold, O), its handler's verbs (the app that
opens its type, while mounted: `registerApp`'s `verbs`, each run on every
selected item that app opens; none for a folder; 10.6), then Create
Shortcut (S), Delete (D, drawn with Del, `keyboardShortcut: "⌦"` as a native
key) and Rename (m; dimmed for more than one item or one that may not be
renamed); an Extension's leads with
Properties (r, its default), which opens the control panel that sets it up
(`classicyExtensionControlPanelId`: a Control Strip module's the Control
Strip panel, the Screen Saver extension's the Screen Saver panel), as its
double-click does (Mac OS 8's "This file adds functionality to your
computer. It cannot be opened." stays for an extension no panel sets up);
an app shortcut's desktop menu and a drive's lead with Open, their default,
too (a stored event, `ClassicyDesktopIconOpen` or
`ClassicyAppFinderOpenFolder`), and a drive's and the Trash's end with
Create Shortcut (S), which offers the desktop (both lie at the root of the
tree, where Windows 98 SE asks "Windows cannot create a shortcut here. Do you
want the shortcut to be placed on the desktop instead?"). A folder window's
File menu is Open ⌃O, New ▸, Create Shortcut, Delete, Rename and Close (the
Trash's Open, Restore and Close); its View
menu Large Icons and Details (the icon and list views), Arrange Icons ▸ (by
Name, by Type, by Size, by Date, each a sort key the Finder's views have; in
the list view only the shown columns') and Line Up Icons (dimmed in the
list view, as Windows 98 SE dims it in the details view); and a right-click
on its white space (`ClassicyFileBrowser`'s `backgroundContextMenu`) View ▸,
Arrange Icons ▸, Line Up Icons and New ▸. New ▸ holds Folder (F), then the
document types the mounted apps declare (`registerApp`'s `creates`, sorted,
by their first free letter: SimpleText's Text Document); it makes "New
Folder", "New Folder (2)"… (`classicyFirstFreeName`, Windows 98's numbering)
or "New Text Document.txt" in the window's folder (none in the Trash or a
read-only, derived or system folder), its icon where the white-space menu
was opened (else the first free cell), selected alone, its name edited at
once (`ClassicyFileBrowserCommands`' `place`, `select` and `rename`).
Create Shortcut (`classicyCreateShortcuts`) makes "Shortcut to <name>"
("Shortcut (2) to <name>"… on a clash), a `file_shortcut` ("File
shortcuts" above), beside each selected item: in a window's folder in the
first free cell, selected there, not renamed (Windows 98 SE leaves the name
as made); beside a Desktop Folder item on the desktop, selected; for the
items whose folder takes none, the desktop offer, whose Yes makes them in
the Desktop Folder; the Trash's items have none, as the Recycle Bin's
lacked it. An application's own desktop icon (`app_shortcut`, no entry of
the tree) has no Create Shortcut: the desktop's File ▸ Create Shortcut
passes it over. The File menus list no verbs (Explorer's listed the
selection's at the top of its File menu; Classicy's File menus are built
without the selection).
Delete, on every route (the menus, the browsers' and the desktop's Delete
and ⌃⌫, a drop on the Trash), asks Windows 98 SE's question first while
Finder is mounted (`moveClassicyItemsToTrash`, `classicyDeleteConfirms`):
"Confirm File Delete" ("Are you sure you want to send '<name>' to the
Trash?"), "Confirm Folder Delete" ("Are you sure you want to remove the
folder '<name>' and move all its contents to the Trash?") or "Confirm
Multiple File Delete" ("Are you sure you want to send these <n> items to the
Trash?"), Yes and No (`classicyDeleteConfirmation`; Finder's
`confirmDelete` data, session-only, under the trust the request arrived
with). Windows 98 SE's Send To (optional, WIG p.67), Select All on the white
space (it stays in Edit and on ⌃A), Refresh (nothing to do in a live tree),
Undo Delete and Undo Rename (Classicy has no file undo), Auto Arrange (the
Finder's View Options' Keep arranged) and Small Icons and List (no Classicy
view) are left out. Drop targets are any element marked
`data-classicy-drop-folder="<path>"` or `data-classicy-drop-desktop`
(`CLASSICY_DROP_FOLDER_ATTRIBUTE`/`…DESKTOP…`); windows, the menu bar, the
Control Strip, the Windows shell's taskbar (`.classicyTaskbar`) and dialogs
block drops. An element marked `data-classicy-drop-activate`
(`CLASSICY_DROP_ACTIVATE_ATTRIBUTE`, the taskbar's window buttons) takes no
drop but answers a drag resting on it, and is found before the blocking
check (`findClassicyFileDropActivator`): once a drag has rested on it for
`CLASSICY_DROP_ACTIVATE_DELAY_MS` (500, the double-click time), from the
move that brought it there, it gets one `classicy:dropactivate` event
(`CLASSICY_DROP_ACTIVATE_EVENT`, a plain `Event` that does not bubble and
carries nothing of the drag); moving on it starts no new wait, leaving it
stops the wait and coming back starts it again, and the drag ending, however
it ends, stops it. It is not highlighted. The drag engine is
`startClassicyFileDrag` (`ClassicyFileDrag.ts`); its optional `onStart()` (at
the 4 px threshold) and `onEnd({ dropped, canceled, lost })` (exactly once
per start; Escape and a lost pointer stream, a window `blur`, a
`pointercancel` or the page turning hidden, end it canceled, and only the
lost stream sets `lost`) callbacks are how the views emit
the appearance `dragStart`/`dragEnd` events (§8, "Package hooks"). Its
`onDrop(target, point, outlineTopLeft, effect)` gets what the drop does,
`ClassicyFileDropEffect` (`"move"`, `"copy"`, `"link"`; Windows'
`DROPEFFECT_*`): a move, unless the package's `layout.transfer.copyModifier`
read Control (a copy) or Control and Shift (shortcuts) at the release (§8).
Further options: `start.ctrlKey`/`start.shiftKey` (the press's keys, which
the copy modifier never reads, though a Control press on a Mac host moves
throughout), `canDrop?(target)` (a target it refuses is neither highlighted
nor dropped on, `onDrop` getting `null`), `effects?(target)` (the effects a
target takes for the dragged items, which bound the copy modifier; none
refuses the target; default `classicyFileDropDestinationEffects`, a move
alone into the Trash), and for a button-2 drag `button: 2` (only that
button's release ends it) with `onMenu?(target, point, outlineTopLeft,
effect)`, called over a target in place of `onDrop` to show the source's
transfer menu, `effect` being what a plain drop there would do, the
browser's `contextmenu` after such a release swallowed
(`swallowClassicyFileDragContextMenu`). While the outline is shown, under
every package, the desktop root (the `.classicyDesktop` around the source)
carries `data-classicy-drop`, the drop effect under the pointer: `"none"`
while nothing there takes the drop (a window, the menu bar, the Control
Strip, a dialog, a target `canDrop` refuses), else `"move"`, `"copy"` or
`"link"`, removed when the drag ends, however it ends (§4.0.1); only a
package's stylesheet reads it (Windows 98's pointers). The sources share
Windows 98 SE's transfer menu through `useClassicyFileDropMenu()`
(`File/ClassicyFileDropMenu.ts`): `{ secondaryDrags, startsDrag(e),
dragOptions(e, { effects, onStart?, transferAt }) }`, where `transferAt(target,
point, outlineTopLeft)` returns the function that does the transfer by an
effect; under `layout.transfer.secondaryButton: "menu"` a button-2 press
starts a drag, whose `onStart` first closes the item's own menu the press
asked for and whose release over a target shows the menu
(`classicyFileDropMenuItems(effects, defaultEffect, ak, onChoose)`,
shell32.dll's menu 200, "Move Here", "Copy Here", "Create Shortcut(s) Here",
a separator, "Cancel", the items whose effect the drop cannot make left
out, as `classicyFileDropEffects(fs?, paths, destination)` says: a move
alone into the Trash, menu 201, no copy of a drive, a system or derived
entry or a Trash item, no shortcut to a Trash item; the default item the
plain drop's), with the bundled access keys M, C and S; Cancel, Escape or a
click elsewhere does nothing. The menu goes through the desktop's
contextual menu with `helpItem: false`, so it carries no leading Help
item, as Windows' drop menu has none. While the
pointer rests within a line step of the edge of a `ClassicyScrollArea`'s
viewport that holds a drop target (a Finder window's contents, a file
browser), the area scrolls toward that edge a line (its `lineStep`) per
press-repeat interval (120 ms, a held scroll arrow's rate), the first after
one interval, until it reaches its end (within a pixel counts) or the
pointer leaves the band; the drop target under the still pointer is found
again after each line. Only the topmost element under the pointer counts,
the dragged element aside, as for the drop target; `findClassicyFileDragAutoScroll(x,
y, { exclude?, elementsFromPoint? })` returns `{ viewport, dx, dy }` or
`null`. Under `layout.transfer.autoScroll` (§8; Windows 98) the WIG's
velocity rule replaces that band and rate, with Windows 98 SE's figures from
shell32.dll's `DAD_AutoScroll` (`File/ClassicyFileDragAutoScroll.internal.ts`):
the pointer is sampled at the drag's start, on every move and every 100 ms
(`CLASSICY_DRAG_SCROLL_SAMPLE_INTERVAL_MS`, the WIG's figure) into a ring of
three (`addClassicyDragScrollSample`); at each sample the area under it
scrolls a line toward each edge the pointer is past when the ring is full,
its velocity (`classicyDragScrollVelocity`: the three pairs' `|Δx| + |Δy|`
times 1024 over one more than their `|Δt|`, rounded down) is at most 20
(`CLASSICY_DRAG_SCROLL_MAX_VELOCITY`) and 250 ms
(`CLASSICY_DRAG_SCROLL_INTERVAL_MS`, half the double-click time) have passed
since the last scroll; the zone runs from the icon size
(`--desktop-icon-size`, Windows' "Shell Icon Size") inside the viewport's
edges to the small icon size (`--icon-small-size`) outside them, over its
scroll bars (`classicyDragScrollEdges`, `findClassicyFileDragVelocityScroll`),
toward an end the axis can still reach. This is automatic scrolling as WIG Ch.5 "Scrolling When Transferring
by Dragging" (pp.64-65) and Ch.6 "Automatic Scrolling" (p.91) and HIG7 p.274
("your application can also scroll the document (using automatic
scrolling)") describe, and as the Mac OS and Windows Finders/Explorer did, so
it runs under every package; it changes nothing outside a drag. An icon
dropped back in its own folder moves as far as the pointer did across the
folder's contents, the scroll the drag caused (or the wheel's) counted. The
desktop's files and folders live in the invisible `Desktop Folder` on the
startup disk; Finder mirrors it as desktop icons (`kind` `file`/`directory`,
`filePath` set).

#### Selection rectangle

A drag from empty space selects icons with a rectangle, as the Mac OS 8.1
Finder does (story 0228-e9l; observed in Infinite Mac, HIG7 pp.288-290
"Selection by Dragging"): on the desktop (from the bare desktop), in a file
browser's icon view (from the space around the icons, the window contents
below them included) and in its list view (from a row's name cell beside its
icon and name, or from below the rows; a press on the icon, the name, a
disclosure triangle or another column is on the row, as before). One engine,
`useClassicyMarqueeSelection` (`File/useClassicyMarqueeSelection.internal.ts`),
serves all three:

- A press without Shift deselects everything at once. The rectangle starts
  once the pointer has traveled `CLASSICY_MARQUEE_THRESHOLD` (2 px) on either
  axis from the press: a 1 px move draws none in 8.1, 2 px does.
- It spans the press point and the pointer, half-open as QuickDraw's rects
  (`classicyMarqueeRect`; an empty one, after a move along one axis, draws
  nothing). An item is touched where the rectangle meets its icon's opaque
  pixels (alpha above half, the drag outline's rule,
  `readClassicyIconOpaqueMask`, read when the rectangle starts and cached by
  image source and size, so a folder of hundreds of items sharing a few
  images reads each image once; a transparent corner of the icon's box does
  not count, and an icon a canvas cannot read counts by its box) or its
  label's box (`classicyMarqueeTouches`). The selection follows it live, as
  it grows and as it shrinks away.
- With Shift held at the press the selection is kept and the touched items
  toggle against it (`classicyMarqueeSelection`; HIG7 p.290). Command (and
  Option) does nothing more than a plain press, as in 8.1.
- A Control-press is not a rectangle: it is Mac OS 8's contextual-menu
  click, and a right-press is the same click (HIGOS8 p.93: "Pressing the
  Control key while clicking on an item displays a pop-up menu … (The
  contextual menu may also be invoked by clicking on an item with the right
  button on a two-button mouse.)"). On the desktop and in a file browser,
  wherever a menu can open (`ClassicyContextualPress.internal.ts`), it does
  what the 8.1 Finder does (Infinite Mac): on empty space (the bare desktop,
  around the icon view's icons, beside a row's icon and name or below the
  rows) it deselects; on an icon or a row it selects it as a press does,
  alone unless it is selected already (then the selection is kept; what a
  menu item acts on is its handler's: Finder's drive menu acts on its one
  drive); it never drags the item or a
  rectangle (moving the pointer tracks the menu); and the menu opens at the
  press. A macOS browser fires `contextmenu` for a Control-click itself;
  elsewhere, where none comes, the press sends one from its target once its
  own task has passed without one (`openClassicyControlPressContextMenu`),
  and swallows the click the browser sends at the release
  (`swallowClassicyPressClick`, the gesture's own click only), as 8.1 had
  no click after it: so in a file browser's list a Control-click no longer
  toggles a row off macOS (Command-click and Shift-click still do; the
  Command-click substitute there, the Windows or Super key, is mostly the
  system's, so in practice discontiguous selection by mouse in the list is
  the Shift-rectangle), and a desktop icon's right-click keeps a selection
  the icon is in. Outside the
  desktop and file browsers, a Control-click is left to the component (the
  lists, `ClassicyTable`, `ClassicyListBox` and `ClassicyTree`, take it as
  Command-click off macOS, and a host's components may use it).
- Release ends it, keeping the selection. Escape cancels it and restores the
  selection from before the press (the 8.1 Finder kept dragging and cleared
  the selection on the queued Escape after the release; the story asks for
  the cancel, as every other Classicy gesture has one). Every other key but a
  bare modifier is held off (`preventDefault`, not passed on) from the press
  to the end, as 8.1 tracked the mouse alone, so an arrow key or type-ahead
  never changes the selection under the rectangle; and the engine compares
  each selection it makes with the selection as it is
  (`getSelection()`), so a change made by code mid-gesture is put right on
  the next move. A lost pointer stream (`onClassicyPointerStreamLost`) ends
  it where it is, as a release would.
- Held past the edge of the window's contents (the `ClassicyScrollArea`
  viewport a file browser scrolls in, less a list's sticky column titles
  where they lie inside it, Platinum's `inList`), the contents scroll a line
  (`CLASSICY_SCROLL_LINE_STEP`, 16 px) at once and every
  `CLASSICY_PRESS_REPEAT_INTERVAL_MS` (120 ms), the scroll arrows' rate
  (HIG7 p.167), until the pointer comes back or the rectangle ends; the press
  point scrolls with the contents, so items scrolled under the rectangle are
  selected.
- Past that edge the rectangle is clipped, never framed again: its sides run
  to the edge and no line is drawn along it, as QuickDraw clipped the
  Finder's frame to the window's contents (8.1, `im/s3-past-3.png`). The
  layer is a clip box, `classicySelectionMarqueeClip` (`aria-hidden`,
  absolute, `overflow: hidden`, at the part of the surface that shows, so the
  rectangle never widens what the scroller can scroll to; it sets no
  `z-index`, `opacity`, `transform` or `isolation`, so it makes no stacking
  context), holding the part `data-classicy-part="selection-marquee"`
  (`classicySelectionMarquee`) at the whole rectangle's geometry, in its
  surface's coordinates. The base sheet gives the part only its place:
  absolute, `z-index` 15 (over icons, 10; on the desktop under every window,
  20 and up, as 8.1 drew the desktop's under the windows over it), no
  pointer events.
- The part carries the desktop's padding-box corner from its own as
  `--classicy-pattern-origin-x` / `-y` (whole px), so a package lays its
  pattern from the desktop, as QuickDraw laid the Finder's from the screen
  (8.1, Infinite Mac: moving the window by a pixel left the frame's checker
  in the screen's phase).
- Platinum draws Mac OS 8.1's two-pixel frame and System 7 the 7.5 Finder's
  one-pixel frame, both the 50% checker in XOR (`mix-blend-mode: difference`
  with white, its white cells at the desktop's odd x + y), each package's
  `selectionMarquee` knobs sizing the pen (`width`) and the checker's tile
  (`tileSize`). QuickDraw inverted an 8-bit pixel's palette index, which no
  blend reproduces, so over a color the frame inverts as RGB does (exact in
  black and white).

**For package authors.** The core draws no look for the rectangle. The base
sheet used to give the desktop's `classicyDesktopSelect` two dotted black
lines; story 0228-e9l removed that look, so an Appearance Package that does not
style `[data-classicy-part="selection-marquee"]` shows an invisible
rectangle (the selection still follows it). Draw the part in your package's
stylesheet, as Platinum's and System 7's `_SelectionMarquee.scss` do, and
give every theme the variables it reads (Platinum and System 7 read their
`selectionMarquee` knobs, which the core floor gives every theme at
Platinum's values, story 0225-ci7's rule; a package reading a knob of its
own that is not on the floor gives it to its themes, since a theme of
another package lacks it and an undefined `var()` voids the declaration). Lay any pattern from
`--classicy-pattern-origin-x` / `-y`, and keep the part's box: the core's
clip box cuts it at a window's edge.

The desktop selects through the store (`ClassicyDesktopIconSelectBox
{ iconIds }`; a Shift-press sends `ClassicyDesktopFocus { keepSelection:
true }`, which focuses Finder without clearing the selection) and keeps the
keyboard: the arrow keys, Tab and type-ahead continue from the selection it
made (`ClassicyDesktopKeyNav.ts`), and a rectangle's selection reports no
keyboard `select` (`ClassicyDesktopIconKeyboardSelection.internal.ts`).

The desktop and the icon view take the arrow keys and Tab by one set of
rules, the Mac OS 8.1 Finder's (Infinite Mac, the 8.1 desktop and an
icon-view window; HIG7 p.282: "the Finder uses arrow keys to change the
selection"): an arrow selects the nearest icon that way
(`nearestIconInDirection`), from the icon selected last for Right and Down
and from the one selected first for Left and Up, and with nothing that way
the selection stays; with nothing selected, Left and Up select the first
icon and Right and Down the last, in reading order (top to bottom, then left
to right: on the 8.1 desktop Left chose Macintosh HD, the top icon, not
Infinite HD, the first by name) (`iconForArrowKey`). Tab and Shift-Tab select
the next and previous icon by the name it shows, from the icon selected
last, and with nothing selected the first and last name (`iconForTabKey`).
At the ends they leave the icons: Tab at the last name moves the keyboard to
the page's next stop after the icons (a dialog, else whatever follows the
desktop in the host's page), Shift-Tab at the first name to the previous
one before them (the Control Strip, a window's last control); in an icon
view, the next or previous stop outside the icons' holder. The selection
stays as it is, and the stop is never another icon of the group
(`moveClassicyFocusOutOf`, `Keyboard/ClassicyTabbable.internal.ts`, which
reads the page's focus order; with nothing after the icons, it puts the
keyboard on the last icon and lets the browser's own Tab leave the page from
there). This departs from 8.1, which wrapped from the last name to the
first: 8.1 owned the screen and its Tab had nowhere else to go, but Classicy
lives in a page, beside a host's content and assistive technology, where a
wrap is a keyboard trap (WCAG 2.2 SC 2.1.2, No Keyboard Trap, a
non-interference criterion), so the requirement wins, as it does for Escape
cancelling the rectangle. The keyboard moves to the icon selected. The list
view's Tab is `ClassicyTable`'s: the list box is one stop, and Tab leaves
it.

The icon view keeps its icons' selection itself (`ClassicyIcon`'s
`selected`, `onSelectedChange` and `onSelectionGesture`), with the 8.1
Finder's rules: a click selects the icon alone, Shift or Command toggles it,
a press on empty space deselects every icon, and a press on an unselected
icon selects it alone at once, while a press on a selected one keeps the
selection. A drag of a selected icon carries the whole selection, as on the
desktop and in the list view: its outline traces every selected icon
(`fileDragParts`), a drop on another folder or the desktop moves every
selected item (`onMoveItems(paths)`), and a drop back in its own folder moves
the selection's other icons as far as the dragged one (`moveBy`, snapped to
the grid; not under "Keep arranged"). The click that ends a drag is no
click: a group nudged and let go over the icon pressed stays selected, as in
8.1 (`ClassicyIcon` ignores the click after a press that became a drag, a
file drag or its own; `ClassicyDesktopIcon` after a file drag). The arrow
keys and Tab change the selection by the desktop's rules (above), the
keyboard moving to the icon selected and scrolling it into view. Its icons
are memoized with stable
handlers, so a selection change redraws only the icons it changes. Its
selection handle (`selectionApiRef`, `{ selectAll, select }`) is lent
through `ClassicyFileBrowser`'s `selectionApiRef` in either view, so the
Finder's Edit → Select All works in icon view too. Its key is the browser's
own, ⌘A (Ctrl-A where that is the browser's), declared `nativeShortcut` like
every editing command (`useClassicyEditMenu`): the app-wide dispatcher leaves
it alone, a text field selects its own text, and the file browser with the
keyboard selects every icon or row (`ClassicyFileBrowser`'s key handler; the
list's table takes it itself). A press on the icon view's empty space puts
the keyboard on its icons (the holder takes focus, `tabIndex` -1), and one
beside a row's name or below a list's rows on the list, so Select All, Delete
and the arrow keys act there after a rectangle, never on the desktop's icons:
the press's `mousedown` is `preventDefault`ed before the focus, since the
browser's own focus would follow the handler and put the keyboard on the
nearest focusable ancestor, the desktop (a text field, the window's controls
and the icons themselves take focus as before; none of them is that empty
space). The browser's `focusTargetRef` is the holder in icon view and the
list box in list view, so a window passing it as `initialFocusRef`, as
Finder does, puts the keyboard there whenever it becomes the focused window.

The list view selects through its table (`ClassicyTableSelectionApi.select`,
which also puts the keyboard cursor and the Shift-range anchor on the first
selected row in the current order, so the arrow keys go on from the
rectangle's rows). The click and double-click ending a press that started a
rectangle on a row are swallowed, so they neither select nor open it: only
the gesture's own (`detail` above 0; a keyboard Space or Enter on a button,
a title-bar control or a link clicks with `detail` 0 and passes), and only
until a task after the first one, or the next press. The list's rectangle is
`ClassicyFileBrowser`'s (it draws it over the list, and tells the list
through an internal context); a `ClassicyFileBrowserViewTable` used alone has
none, and its rows still drag from anywhere in the name cell. A
`ClassicyFileBrowserViewIcons` used alone keeps its own.

### Mirroring to a backend

```ts
import { registerClassicyFileSystemAdapter } from '@classicy/classicy'

registerClassicyFileSystemAdapter({
    id: 'my-backend',
    // journal mode: every mutation, with a persisted monotonic seq (gap = missed delivery)
    onChange: (entry) => { /* { seq, op: "write"|"mkdir"|"rmdir"|"meta"|"load"|"move"|"copy", path, to? (move, copy), data?, metadata?, unsetMetadata? (move: removed keys; copy: keys left off), timestamp } */ },
    // snapshot mode: debounced full tree + sha256 hash
    onSnapshot: (snapshot) => { /* { tree, hash, seq, storageKey, timestamp } */ },
    // two-way boot sync; errors degrade to local-wins
    reconcile: async (local) => ({ action: 'useLocal' }),  // or { action: 'replace', tree }
}, { snapshotDebounceMs: 500 })
```

All hooks are optional (capability-based). Register at app entry before
rendering. Re-registering an id replaces it; `unregisterClassicyFileSystemAdapter(id)`
removes it. `flushClassicyFileSystemPending()` writes every storage key's
debounced persist now, as `pagehide` does; a test harness that gives each case
a fresh `localStorage` calls it first, or the next case's first instance drains
the last case's pending write into the fresh storage and reads it back as its
tree. Adapter exceptions are isolated — a faulty adapter can never block
local operation. Derived folders (Applications, Extensions, Control Strip
Modules) never journal, and their `_derived` entries never reach persistence:
`snapshot()` (the localStorage write and every adapter snapshot, whose `tree`
and `hash` are built from the stripped serialization) leaves them out at any
depth, and they are rebuilt on load. So switching Appearance Packages, which renames derived
entries, never changes persisted bytes or a snapshot hash. Their icons follow
the active package without a rebuild: each derived folder's own icon and a
Control Strip module file's default icon are the core's URLs (as are the
seeded folders' and drive's, and a new folder's), which every icon surface
draws as the active package's and theme variant's (§5, "A core icon URL
stands for its key"); so does an app's or module's icon given as a core URL
(the built-in modules' `fileIcon`s are). **Upgrading:** an
adapter sees one snapshot-hash change on the first save after upgrading to a
build with this rule, as the derived entries leave the persisted tree.

### Mirroring the desktop state

The desktop state (`localStorage["classicyDesktopState"]`: the active and
custom themes, windows, icons, the Control Strip, Finder's views and every
other setting) mirrors to a backend the same way, so a signed-in user's look
and layout follow them across devices (story 0229-ymq;
`ClassicyStateAdapter.ts`, implementation `ClassicyStateSync.internal.ts`):

```ts
import {
    flushClassicyState,
    reconcileClassicyState,
    registerClassicyStateAdapter,
} from '@classicy/classicy'

registerClassicyStateAdapter({
    id: 'my-backend',
    // debounced, one at a time: { state, hash, seq, storageKey: "classicyDesktopState", version, timestamp }
    // must throw or reject when it did not store the snapshot
    onSnapshot: async (snapshot) => { /* … */ },
    // at boot, on Classicy's retries and on reconcileClassicyState(); bounded;
    // errors, timeouts and invalid states keep local
    reconcile: async (local, { signal, reason, userActed }) =>
        ({ action: 'useLocal' }),  // or { action: 'replace', state, merged? }
}, { snapshotDebounceMs: 500, reconcileTimeoutMs: 5000 })
```

Register at app entry, before rendering; both hooks are optional, and
re-registering an id replaces it (`unregisterClassicyStateAdapter(id)`,
`getClassicyStateAdapters()`). With none registered nothing changes, and
localStorage stays the primary store either way.

- **The snapshot.** `state` is `sanitizeStateForPersistence`'s output as
  JSON, byte for byte what localStorage holds, so it carries every field
  the build persists, a new one included, and never the built-in themes
  (`availableThemes`; a built-in active theme is its reference,
  `{ id, package, defaults? }`) or session state (the shortcut registry,
  parade icons, dialogs, hidden apps, window gesture flags, HyperCard's
  runtime and undo, the screen saver's `active`, the Browser's history).
  `hash` is the sha256 hex of that JSON. `version` is the
  `@classicy/classicy` version that built it, so a backend can refuse to
  let an older build's copy replace a newer one's.
- **What counts as a change.** The saved state holds the virtual clock as
  one of two fields, as the provider's `clockPersistence` says (Date & Time,
  "Clock persistence"): under `"offset"`, the default, a running clock is
  `DateAndTime.clockOffsetMs` (its lead over the host's clock, in ms) with
  no `dateTime`, and a paused clock, or one held at its upper bound, is
  `DateAndTime.dateTime`; under `"absolute"` it is always `dateTime`. A
  backend reading the clock from a snapshot reads whichever is there (the
  clock's time at any moment is the host's time then plus
  `clockOffsetMs`, or `dateTime`). The menu bar clock writes the store's `dateTime` once a
  minute, which changes a saved `dateTime` (and never a `clockOffsetMs`).
  That tick is not a change: whether to send, and `seq`, follow a key that
  leaves both clock fields out (the sha256 of the saved state without
  `dateTime` and `clockOffsetMs`) plus the clock edits this page saw. A write of the clock is an edit unless it is
  the menu bar clock's tick (it notes each one,
  `ClassicyClockTick.internal.ts`) or moves the virtual clock with the real
  one, within 1 s of the last tick or edit (a host running the clock
  itself; one running it faster drifts past that 1 s and counts). So an idle desktop
  sends nothing; a snapshot sent for any other reason carries the clock as
  it is saved, `clockOffsetMs` or `dateTime`.
- **`seq`** is the version of the saved state in this browser: one more
  each time it changes as above, stored in
  `localStorage["classicyDesktopState:seq"]` (with `:seqContent`), the
  larger of the stored and remembered value, so it grows across reloads
  and follows another tab's. Whether the state changed is judged against
  this page's own last state (the stored one only before it has one), so
  two tabs' different states do not count each other up. Gaps are normal (the local snapshot handed to
  `reconcile`, another tab's snapshots, changes the debounce coalesced);
  two tabs reading the same value may give two different states the same
  number; clearing the site's data starts it again at 1. It orders one
  browser's states, never two devices'.
- **When.** One shared timer, the shortest registered `snapshotDebounceMs`
  (default 500 ms) after the last store change; the localStorage write
  keeps its own 500 ms. An adapter is never handed the key it has (a
  delivery that throws or rejects is logged, `error`, `ClassicyStateAdapter`,
  and forgotten, so the next change sends again), and gets one delivery at
  a time: a snapshot due while one is under way waits, and only the latest
  is sent when it ends, so an older state never lands after a newer one.
  A snapshot still due when the page is left (`pagehide`) or hidden
  (`visibilitychange` to hidden, after which a mobile browser may discard
  the tab with no `pagehide`), on its debounce or waiting behind a delivery
  under way, is sent then, at once and alongside that delivery,
  best-effort, and the pending localStorage write is made with it, so the
  backend never gets a state this browser did not save. Only the tab
  holding the session sends (§1, "One tab at a time"): a snapshot that comes
  due while this tab may not write waits until it may, and one still due
  when another tab takes the desktop is sent before this tab lets go. An `onSnapshot`
  that cannot store (offline, signed out) must throw or reject: resolving
  tells Classicy the backend has it.
- **Boot reconcile.** `ClassicyDesktop` runs the page's first reconcile when
  it first mounts in the browser, after the local load and migration, and
  draws only its empty shell (as on the server) until it settles. Each
  adapter implementing `reconcile`, in registration order, is offered the
  local snapshot and `{ signal, reason, userActed }` (below), and has
  `reconcileTimeoutMs` to answer
  (default 5000 ms; finite, above 0 and at most 2^31 − 1, else the default
  with a warning); then its `signal` aborts, a late answer is ignored and
  the next adapter is asked, so the desktop waits at most the sum of those
  timeouts. The first valid `replace` wins (unless this computer holds work
  that adapter never took: the user is asked, below): its `state` goes through the
  localStorage load path itself, as JSON (no `__proto__` key survives), the
  same shape check (every container the default state holds must be a
  container of the same kind, before and after the merge, and every app
  record and its windows, every desktop icon and every custom theme an
  object; a `windows` value or window that is no record is dropped by the
  migration, as on a local load), merged over the defaults, `migrateClassicyState` (a state an
  older build saved is upgraded as it would be on load), the built-in active
  theme refreshed from the code and the drawn package's defaults in place of
  another's; then it is saved to localStorage at once and applied. The
  session's `availableThemes` and this browser's `Desktop.fsVersion` (a
  file-system reload epoch) are kept, and a provider's `defaultState` no
  longer seeds (`wasHydratedFromStorage()` is true). The adapters after the
  winner are asked too, with the adopted state as `local`: a `useLocal`
  makes them take it as their next snapshot; a `replace` of theirs is not
  adopted over the winner's: they stay held, with a warning and no retry
  timer, until the host's next `reconcileClassicyState()`.
  The winner is not sent back what it just handed over. An error, a
  timeout or a state without the saved shape keeps the local state with a
  `classicyLog` warning.
- **No snapshot before a successful reconcile.** An adapter implementing
  `reconcile` takes no snapshot (and `flushClassicyState()` counts it as not
  taken) until a reconcile with it has succeeded in this page, a `useLocal`
  or an adopted `replace`; until then the local state may be a new device's
  defaults or an old device's stale desktop, and sent, it would replace the
  account's copy on every device that trusts it. This holds whether or not
  the page loaded a saved state of its own: a saved state can be as stale
  as none. A failed one (error, timeout, invalid state) is asked again
  10 s later (`CLASSICY_STATE_RECONCILE_RETRY_MS`), each failure in a row
  doubling the wait up to 5 minutes (`CLASSICY_STATE_RECONCILE_RETRY_MAX_MS`),
  and by every `reconcileClassicyState()`; a retry is a later reconcile (a
  `replace` is adopted as a restart, below), and its success sends the
  snapshot held meanwhile. A later reconcile that fails holds the adapter
  again. An invalid copy is never overwritten from this device: the host
  repairs or removes it. An adapter registered once the page's first
  reconcile has started is asked on its own at once. Snapshots of every
  adapter also wait while any reconcile runs, and until the page's first one
  settles when one will run.
- **Why it is asked, and whether the user has worked.** The context's
  `reason` is `"boot"` (the page's first reconcile), `"retry"` (Classicy
  asking again after a failure, or an adapter registered after the first
  reconcile) or `"request"` (the host's `reconcileClassicyState()`).
  `userActed` is true when this computer holds work the adapter never took:
  an earlier session left its work unsent (below), or the page has had a
  trusted `pointerdown` or `keydown` since the desktop was last drawn
  (loaded, or an adopted state) and either a press came after the latest
  state the adapter holds (the last snapshot it took, counted when that
  snapshot was built, or its own adopted state; an adapter that has taken
  none counts every press since the desktop was drawn), or the live state
  is not that state. A press counts even when it changes no saved state
  (typing in an open document, which a restart onto another state would
  drop); the state test catches a press's change that lands after a
  snapshot built while the press was down (on release, after a menu's
  flash, from an async handler), which a count cannot bound. One
  capture-phase listener counts the presses from the page's first
  reconcile on, whatever is registered, so the work done while a failing
  request runs, or before an adapter registers late, counts too.
- **Unsent work survives the page.** `localStorage["classicyDesktopState:unsent"]`
  (beside `:seq` and `:reset`) lists, as a JSON array, the ids of the
  adapters this browser holds work for that they never took. An id is
  added, synchronously, when a snapshot comes due for an adapter that is
  held while `userActed` is true, or comes due while a reconcile holds every
  snapshot (a host's request or a retry under way, sent once it settles),
  when a delivery to it fails while `userActed` is true, and when the user
  is asked (below); it is removed when the adapter takes a snapshot built
  after it was added (or one it already had), when its state
  is adopted (Use Saved, a `merged` replace, a host's request), and for
  every adapter by Reset PRAM. Only adapters that take snapshots are
  listed: one that never does could never take the work. At the next boot,
  a listed adapter's context carries `userActed: true`, and its `replace`
  that is not `merged` is not adopted: the boot settles on the local state,
  the desktop draws, the adapter is held with no timer, and the desktop
  asks, as below; a `useLocal` syncs it and sends this computer's state
  (after the snapshot debounce, with no change needed: any `useLocal` while
  `userActed` does), which removes the id. So a reload out of the alert, or a backend
  down for the whole session, never drops the work unasked. An id whose
  adapter is not registered is ignored (and kept). A snapshot sent as the
  page hides is taken to have landed: the page is gone before it can learn
  otherwise. A host can close that gap itself: a snapshot carries this
  browser's `seq` and `hash`, and `reconcile` gets `local` with both, so an
  adapter that keeps, per browser, the last `seq` it stored sees at the next
  boot that `local.seq` is past it, and can answer `useLocal` or a `merged`
  replace (Classicy gives no browser identity; the host keeps one).
- **A boot or a retry never replaces the user's work unasked.** On a
  `"boot"` or a `"retry"` with `userActed`, a valid `replace` is not adopted
  on the spot: the adapter stays held, its retry timer stops, and the
  desktop shows a caution alert (`Desktop.systemDialog` `"syncChoice"`,
  never persisted; it waits while another system or error alert is up):
  "Use your saved settings on this computer?" — "This computer has changes
  that were never added to your saved settings. Using the saved settings
  replaces this computer's, and those changes are lost. Keeping the
  current settings replaces the saved ones on every computer that shares
  them." That holds at boot, on a retry and after a late registration.
  **Use Saved** adopts the answer, a restart; **Keep Current** keeps this
  desktop, marks the adapter synced and sends it. Neither is the default,
  since either may lose work (HIG7 p.206: "Don't use a default button if
  the most likely action is dangerous ... When there is no default button,
  pressing Return or Enter has no effect"), and the alert, not a button,
  takes the keyboard focus (`ClassicyAlert`'s `defaultButtonId={null}`),
  so a keystroke meant for a field the user was typing in answers nothing.
  (The label summarizes the condition and the narrative its consequences,
  HIGOS8 1997 p.61; the buttons are verbs of three words at most, HIG7
  p.206; the message says what happens in the user's words, HIG7
  pp.310–311.) An adapter that merged `local` into its answer says so with
  `{ action: "replace", state, merged: true }`, which is adopted without
  asking. A host's request adopts as before (its `userActed` is
  informative); a host's request while the alert is up settles it (the
  alert closes). Unanswered when the page closes, the work stays listed as
  unsent, and the next boot asks again.
- **Later reconciles.** `reconcileClassicyState()` runs one again, when the
  remote copy may have changed under the page (a user signing in): it
  resolves true iff the state was replaced, never rejects, and concurrent
  calls share one run; a call made while Classicy retries an adapter waits
  for that retry, then runs in full. The desktop stays drawn meanwhile. An adopted state
  is a restart: the gate closes, the store is replaced and the desktop's
  subtree is keyed anew in one synchronous step, so the mounted tree never
  renders or runs an effect against the adopted state; the new tree's apps
  register again (their windows, icons, menus and shortcuts). Host apps
  inside the desktop lose their component state then; a host that wants to
  avoid it reconciles before it mounts the desktop after a sign-in. Edits
  made while a later reconcile runs are part of no snapshot yet, and a
  `replace` drops them.
- **`flushClassicyState()`** saves now: writes localStorage and hands each
  adapter the current snapshot, canceling the pending debounce (after a
  reconcile that runs), resolving true when every adapter took it (or had
  it); false when one failed or has no successful reconcile yet. For a host
  about to sign the user out or leave; it waits as long as the adapters do.
- **Special ▸ Reset PRAM**, when an adapter takes snapshots, says in its
  alert that the settings are cleared "on this computer and on every other
  computer that shares them" (a caution alert says what the action does in
  the user's words: HIG7 pp.195, 310–311; HIGOS8 1997 pp.62–63). On Reset it
  shows the wristwatch (HIG7 p.270), stops saving (so neither a pending
  save nor the reload's own `pagehide` writes the desktop back), removes the
  saved state (when that throws, nothing is reset: saving starts again, the
  error is logged and the page stays, `resetClassicyPersistedState`
  returning false), hands every such adapter a snapshot of a first session's state, a
  provider's `defaultState` seed included, its clock the host's time at the
  reset (under `"offset"` a `clockOffsetMs` of about 0: 0 or a few ms
  below it, the time the reset takes between its clock's stamp and its
  save, so a backend must not compare it to 0 exactly) unless the seed
  sets one (so the backend's copy resets too, as Drive Setup's Initialize hands the file-system adapters the erased
  tree), waits for them for at most 5000 ms, then reloads; the boot after it
  skips its reconcile, once (`localStorage["classicyDesktopState:reset"]`),
  and sends its state. A second Reset meanwhile does nothing. With no
  adapter taking snapshots it reloads at once as before and marks nothing: a
  reconcile-only adapter's copy is read-only to Classicy, and comes back.
- **Servers.** Without a `window` nothing is scheduled or read: a store
  change sends nothing, `reconcileClassicyState()` resolves false without
  asking anyone, and `flushClassicyState()` resolves true.

The example app shows one (`example/src/stateSync/mockStateAdapter.ts`, the
shape of a production adapter: pushes deduplicated by hash, sent with
`keepalive` when under 60 KiB, since the Fetch standard caps in-flight
`keepalive` bodies at 64 KiB in all and fails a larger one, and the
account's copy winning in reconcile) against a mock backend its dev and
preview servers run (`example/mockStateServer.ts`, in memory): open it in two
browser profiles with the same `?stateSync=<account>`, and a theme or window
layout changed in one is there in the other after a reload.
