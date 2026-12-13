# Windows shell

The Windows 95/98 shell a package's layout asks for: the taskbar, the Start menu, the status area and the shell's dialogs.

Read this when you touch Windows 98's shell or a layout flag it keys on.

### Windows Shell

Plan 0020-w98 (`docs/plans/0020-w98-dsgn-windows-98-shell-taskbar-and-window-menu-bars.md`)
gives the Windows 95/98 shell to a package whose layout asks for it: a
taskbar in the Control Strip's place, a Start menu, window menu bars that
end with Help, and Windows' minimize, maximize, sizing border, system menu
and dialog captions. Every piece is keyed on an optional layout flag
(`ClassicyAppearanceLayoutSchema`; absent, Mac OS 8's behavior), so
Platinum, System 7 and Storybook's `mirrored` package render and behave as
before; Windows 98 declares them all (`windows98.json` `layout`):

| Flag | Windows 98 | Absent (every other package) | Where |
|---|---|---|---|
| `menuBar.placement` | `"window"`: a headless screen bar, each window its own bar | `"screen"` | Theming, "Arrangement" |
| `taskbar` (`startLabel`, `startBanner`) | the taskbar, the Start menu (its banner), CTRL+ESC | the Control Strip | below |
| `window.collapse` | `"minimize"` | `"shade"` | Window Order & Focus Succession |
| `window.zoom` | `"maximize"` | `"standard"` | the same |
| `window.titleDoubleClick` | `"zoom"` | a collapse | the same |
| `window.frameEdges` | `"resize"` | `"move"` | the same |
| `window.systemMenu` | `true`: the window pop-up menu, ALT+SPACE, ALT+F4 | `false` | Contextual Menus |
| `window.captionTooltips` | `true` | `false` | Window Order & Focus Succession |
| `window.utilityTitle` | `true`: a palette's (tool window's) small caption carries its title | `false`: one title-less band | Window Order & Focus Succession |
| `dialog.caption` | `"titled"` | `"plain"` | the same |
| `dialog.modality` | `"application"`: no scrim; the modal's own app's other windows `inert`, a press there beeps and refocuses the dialog | `"desktop"`: every modal's desktop-wide scrim | Window Order & Focus Succession |
| `document.titleAppName` | `true`: "<document> - <app>" window titles (WIG Ch.6 p.78) | the document's name alone | SimpleText, the taskbar buttons |
| `find.window` | `"filesOrFolders"`: Find File is Windows 98's Find: All Files (Start ▸ Find, F3) | `"findFile"`: Mac OS 8.1's Find File | Find File and search sources |

The window behaviors (minimize and `classicyVisibleSuccession`, maximize and
`restoreRect`, the sizing border, keyboard Move and Size, the window
registry, attention, the taskbar band) are under Window Order & Focus
Succession ([windows.md](windows.md)); the system menu under Contextual Menus
([menus-and-keyboard.md](menus-and-keyboard.md)); Help in one
menu, and the window bar's Help and About under a taskbar, under App display
overrides ([theming.md](theming.md)). Under a taskbar a window bar's Help leads with Help Topics
(`APPLE_GUIDE_SHOW_HELP_TOPICS_EVENT`, as Start ▸ Help does, under
`help.topicWindow: "winhelp"`) and What's This? (W, Shift+F1 drawn only,
`startClassicyWhatsThis`, under `balloonHelp.contextHelp: "whatsThis"`), and
a non-alert modal whose content holds a described control draws the title
bar's "?" box (`onHelp`, carrying `data-classicy-whats-this`, so its second
press ends the mode). The look is the package's (`_Taskbar.scss`, `_StartMenu.scss`,
`_ShellDialog.scss`, `_MenuBar.scss` (window menu bars), `_Window.scss` in
`packages/appearance/windows98/src/styles/components/`, from its `taskbar`,
`startMenu`, `shellDialog` and `menuBar` knobs and `startMenu` colors). The example
app marks Demo `showInQuickLaunch` and passes `userName`, so it shows a
host's Quick Launch button and Log Off; `Appearance/Windows 98/Shell`
(`Windows98Shell.stories.tsx`, helpers in `storybook/.storybook/windows98.ts`)
draws every scene.

**The Start menu** (`Taskbar/ClassicyStartMenu.internal.tsx`, items from
`classicyStartMenuItems`, `ClassicyStartMenuItems.internal.ts`; WIG Ch.3
p.15, Figure 3.1) is a `ClassicyBevelButtonPopup` (`#classicy-start-menu`,
`classicyStartMenu`) against the Start button, flipped onto the band's edge,
with the layout's `taskbar.startBanner` as its `aside`
(`classicyStartMenuBanner`, `start-menu-banner` part; while the active
package registers its own `startMenuBanner` system art, `useClassicyOwnAsset`,
it is that bitmap, `classicyStartMenuBannerArt`, `role="img"` named by the
banner text, Windows 98's Explorer bitmap 157 at the foot with its first row
stretched above; the Start icon carries `classicyTaskbarStartFlag` while the
package registers its own `appleMenu` art, never Platinum's) and Windows' menu loop
as its `keyboard`: About This Computer, Programs ▸ (the Applications folder's
mounted apps), Documents ▸, Settings ▸ (Control Panel ▸, the balloon
toggle), Find ▸ Files or Folders... (under `find.window: "filesOrFolders"`
while Find File is mounted), Help, Run..., Empty Trash… and Reset PRAM…, Log
Off <name>... and Shut Down... . The Start button toggles it, and so does CTRL+ESC anywhere on
the page (`useClassicyTaskbarKeys.internal.ts`, WIG App. B Table B.2; not
while a modal's scrim is open, so it works over an application modal; the
WINDOWS key is Command and is not bound; the items carry explorer.exe's
access keys, P, D, S, C, T, F, H, R, L, u). A press that opens it is followed to
its release (`classicyStartPressRelease`): over an enabled leaf it chooses it,
off the menu and the button it closes. The Start button's button 2 opens Open
and Explore (`classicyStartButtonMenuItems`) on the Applications folder, and
Find... (F) looking in it under `find.window: "filesOrFolders"`.

**The taskbar.** `ClassicyDesktop` mounts `ClassicyTaskbar` (`Taskbar/`) in
the Control Strip's place, at the same point among its children, and no
strip: a `<nav>` along the
bottom, or the edge it is docked to (z-index 355) with the Start button (`taskbar-start`, `open`; its
tooltip Windows 98's "Click here to begin.", forced, 500 ms, never over the
open menu), a
button per open primary window from the window registry (`taskbar-tasks`;
no modal, palette or window with `taskbarButton={false}` (Finder Preferences,
About This Computer); `active` for the active window or, under its app's
dialog or palette, the app's front window; `collapsed`; `pressed`; a click
restores, minimizes or activates through the registry at a button-1 release
over it (never after a release elsewhere or a lost pointer stream), button 2
activates the window (unless it is minimized) and asks for its `systemMenu` at the release; creation order for the session; a cut-short title
is a forced 500 ms tooltip; each carries `data-classicy-drop-activate`, so a
file drag resting on it 500 ms restores or activates its window, never
minimizing it, WIG Ch.3 p.16; `classicyTaskbarTaskAttention` while its
record's session-only `attention` is set, below) and the status area
(`taskbar-tray`). It takes
`controlStrip`'s `disabledModules` (published for the control panel, as the
strip does) and `hideModules` for `controlStrip={false}`, and publishes its
measured height as the taskbar band. Its inner edge (`classicyTaskbarSizer`,
`taskbar-sizer`, `Taskbar/ClassicyTaskbarSize.internal.ts`) sizes it by a
drag: whole rows at the top or bottom, px at a side, between one row (the
Start button's width) and half the desktop, stored per edge as
`Desktop.taskbar.size` (`ClassicyDesktopTaskbarSetSize`,
`classicyTaskbarSize`); past one row the root carries `classicyTaskbarRows`
and the list `classicyTaskbarTasksRows` with `--classicy-taskbar-rows|columns`,
paging only once every row is full. Start, Quick Launch, the window buttons
and the tray are one Tab stop each with a roving focus
(`useClassicyTaskbarRovingGroup`, `classicyTaskbarRovingKey`). A file let go
on a window button gets `classicy:droprefused` and the `taskbarDrop` shell
dialog. Pressing any of it, or a window's menu bar, keeps the desktop's and
every folder window's selection (only a press on `#classicyDesktop` itself
clears the icons).

**The status area.** Under a taskbar the strip's modules are its notification icons
(`ClassicyTaskbarTray.internal.tsx`, WIG Ch.10 pp.211–212): the strip's
arrangement, none under `hideModules` (`classicyTaskbarTrayModules`; the
strip's `visible` and `hiddenModules` are not read, since under the shell
the control panel is Taskbar Properties and nothing edits them); each its own
component keyed `id:revision`, a `button.classicyTaskbarTrayIcon` (`open`
while its surface is) opening its own `ClassicyBevelButtonPopup`
(`classicyTaskbarTrayPopup`, flipped above the band). Button 1 opens
`content`, else `menuItems` (after 500 ms when the menu has an `isDefault`
item, so a double-click runs that item alone); button 2 opens `menuItems` at
the pointer; the label (the module's `trayLabel`, else its label: Sound's
"Volume" / "Volume (muted)") is a forced 500 ms tooltip, and Shift+F10 or the
Application key on a focused icon opens its menu. The menu is the tray's own
copy (`classicyTaskbarTrayMenuItems`): a module's `panel` makes its Open item
(`classicyControlStripOpenControlPanelItemId`) the default, and gives a module
with no menu that one command (Sound's "Open Volume Controls"); no What's
This?, as systray.exe's menus have none. Then the menu bar
extensions' region, `ul#classicyDesktopMenuExtensions`
(`classicyTaskbarTrayExtensions`; an extension there is its icon alone, else
the package's generic application icon, never its children or text), which `ClassicyMenuBarExtension` looks up
again when the placement or the taskbar's presence changes; then the clock
(`ClassicyTaskbarClock.internal.tsx`, `time.classicyTaskbarClock`, the
`clock` part): `h:mm AM` (`HH:mm` under `militaryTime`), hidden while
`DateAndTime.show` is false, the long date (`dddd, MMMM dd, yyyy`) a forced
500 ms tooltip, a double-click opening Date & Time, button 2 the taskbar's
menu led by Adjust Date/Time (`isDefault`); it shares the menu bar clock's
tick (`Widgets/Time/useClassicyClockTime.internal.ts`, which writes
`DateAndTime.dateTime` each minute), so the store keeps time under the
headless screen bar. The strip's
`collapsed`, `width`, `edge` and `bottom` stay stored, unused. Button 2 on
the taskbar's background opens its own menu (`ClassicyTaskbarMenu.internal.ts`,
Windows 98 SE's explorer.exe menu, plan 0020-w98 E1): Toolbars ▸ Quick
Launch (over the bar and its bands only; `ClassicyDesktopTaskbarSetQuickLaunch`,
stored as `Desktop.taskbar.quickLaunch`, absent = shown), Cascade Windows
and Tile Windows Horizontally (stacked) / Vertically (side by side), placing
each shown window button's window from the back through the registry's
`place` command as ReactOS's `CascadeWindows`/`TileWindows` do
(`ClassicyTaskbarArrange.internal.ts`), Minimize All Windows (one
`ClassicyWindowCollapse` per window with a Minimize box, from one handler,
the active window last), the one Undo of the last of those (Undo Cascade,
Undo Tile, Undo Minimize All, which a window opening or another window's
activation forgets), and Properties (the Control Strip control
panel). Quick Launch (`ClassicyTaskbarQuickLaunch.internal.tsx`) follows the
Start button: the Finder, Show Desktop (Minimize All, then its Undo) and the
apps marked `showInQuickLaunch` (a runtime mark,
`App/ClassicyQuickLaunchApps.internal.ts`), each band then led by a
`classicyTaskbarGripper`. Past one row at their least width (the package's
`min-width` and `column-gap`, measured) the window buttons page
(`classicyTaskbarTasksPaged`, an up/down `classicyTaskbarPager`).

**Docking and Taskbar Properties.** The taskbar docks to any edge (plan 0020-w98 E4,
`Taskbar/ClassicyTaskbarDock.internal.ts`): a drag of its empty area moves it
to the edge whose diagonal quarter of the desktop holds the pointer, stored
as `Desktop.taskbar.edge` (`ClassicyDesktopTaskbarSetEdge`; root classes
`classicyTaskbarEdge<Edge>`, `classicyTaskbarVertical` at a side, where the
buttons stack and page down the band), and the band lies on that edge
(`setClassicyTaskbarBand(px, owner, edge)`, `getClassicyTaskbarInsets`; every
geometry function's band argument takes insets, a number being the
bottom's), so windows, maximize, Cascade and Tile, Clean Up and menus keep to
the work area, and the Start menu and tray pop-ups open toward the desktop.
Under a taskbar the Control Strip control panel is Taskbar Properties
(`Taskbar/ClassicyTaskbarProperties.internal.tsx`; Windows 98 names the panel
"Taskbar & Start Menu" through its `apps`): Always on top (off:
`classicyTaskbarBelow`, z-index 15, until the taskbar is used, and no band,
so a maximized window covers it), Auto hide
(`classicyTaskbarAutoHide`, `collapsed` while slid off to a 2 px strip, no
band), Show small icons in Start menu (`classicyStartMenuSmallIcons`, no
banner) and Show Clock (above them explorer's preview,
`classicyTaskbarPropertiesPreview` and its `…StartMenu`, `…Taskbar`,
`…NoClock` and `…Window` pieces drawn from the page's choices, painted by the
package from the system art `taskbarPreview` and `taskbarPreviewShadow`),
written together by `ClassicyDesktopTaskbarSetOptions`
on OK or Apply (`Desktop.taskbar.alwaysOnTop|autoHide|smallStartMenuIcons|showClock`,
defaults from `classicyTaskbarOptions`); Clear
(`ClassicyDesktopTaskbarClearHistory`) empties Documents and the Run history.

**The shell's dialogs.** The Start menu (plan 0020-w98 E2) adds Documents ▸ (the session's recent
documents, `File/ClassicyRecentDocuments.internal.ts`: Finder's
`ClassicyAppFinderOpenFile` records each document it opens, trusted opens
only, most recent first, at most 15, `ClassicyAppFinderPathsMoved` renames
them; store-free, never persisted), Run..., and, after Empty Trash… and
Reset PRAM…, Log Off <name>... (only with `ClassicyDesktop`'s `userName`) and
Shut Down...; Find ▸ Files or Folders... (Find File and search sources,
[finder-and-files.md](finder-and-files.md)); no Favorites. Those open the shell's dialogs through
`ClassicyDesktopShowSystemDialog` (`"shutDown"`,
`"run"`, `"logOff"`, and the taskbar's `"taskbarDrop"` message box (titled
"Taskbar", the stop icon, as explorer.exe's `ShellMessageBox(…, 711, 518,
MB_ICONHAND)`), accepted
only under `layout.taskbar`), which
`ClassicyDesktop` draws (`Taskbar/ClassicyShellDialogs.internal.tsx`, mounted
only under a taskbar; Windows 98 SE's shell32 dialogs): Shut Down Windows
(dialog 1064: icon `system.shutDown`, shell32 #136 under Windows 98; OK,
Cancel and Help, which dispatches `APPLE_GUIDE_SHOW_HELP_TOPICS_EVENT` and
leaves the dialog open; Stand by: a dark `classicyPowerScreen` until a key or press; Shut down:
`closeClassicySessionPrograms`, then "It's now safe to turn off your
computer." until a key or press reloads; Restart: the programs closed, then
`startClassicyFreshSession("restart")`, a reload replaying the startup
screen with settings and files kept; the last choice stored as
`Desktop.taskbar.shutDownChoice`), Run (`ClassicyRunCommand.internal.ts`: an
http(s) URL through `ClassicyDesktopOpenUrl`, a path through Finder, an app
by id or name; else Windows' "Cannot find the file" message; history in
`Desktop.taskbar.runHistory`, 26 at most) and Log Off Windows (Yes runs the
host's `onLogOff`, else a reload). Shut Down and Log Off draw
`classicyShellDialogDim` over the taskbar (z 358) for the package to dim.
Closing the programs writes the state at once (`flushAppManagerPersistence`).
