# Windows 98 Appearance Package: design

The full account of what `@classicy/appearance-windows98` ships and how each
part follows Windows 98 Second Edition. The package README
([`README.md`](README.md)) summarizes it; this file is not published to npm.

## What it ships, in detail

- **Thirty-four themes.** The thirty-three color schemes of Windows 98
  Second Edition's Display control panel, each read from the scheme Windows
  98 SE's own `SHELL2.INF` writes to the registry (its 29 system colors,
  its border, scroll bar, caption, small caption and menu sizes, and its
  caption, small caption, menu, message box and icon fonts), under Windows
  98's own names: **Windows Standard** (id `windows98`, the package's
  defaults: navy title bars shading to light blue, which a fresh Windows 98
  draws, the `#C0C0C0` face and the teal desktop), Windows Standard (large)
  and (extra large), Brick, Desert, Eggplant, High Contrast #1, #2, Black and
  White, each in its (large) and (extra large) sizes too, Lilac and Lilac
  (large), Maple, Marine (high color), Plum (high color), Pumpkin (large),
  Rainy Day, Red, White, and Blue (VGA), Rose and Rose (large), Slate,
  Spruce, Storm (VGA), Teal (VGA) and Wheat (ids `windows98Brick`,
  `windows98HighContrastBlackLarge` and so on; every id the package shipped
  before is kept). The named schemes' captions are flat, as Windows 98
  stores them. And **Windows 95** (id `windows95`): Windows Standard's
  palette with flat navy title bars and raised toolbar buttons, as Windows
  95 drew them. Every scheme is a recoloring of one stylesheet: the
  title-bar colors, the selected text's, the ToolTip's (each scheme's own:
  Brick's dark red on its pale face), the desktop labels', ButtonText,
  GrayText, the scroll bar's, the window borders' and the Start menu banner's
  are the package's own
  color families, editable in the Colors tab beside the palette (Help's
  green jumps among them, the same in every scheme), and its
  fonts the package's own font rows in the Fonts tab (Times New Roman in
  Eggplant's and Rose's captions and menus, Arial in Brick's caption and
  Lilac's, larger faces in the large schemes).
- **The Windows shell.** No menu bar crosses the top of the screen: each
  window has its own, under its title bar, ending with a Help menu that
  holds Classicy's help commands, the application's own and, last, "About"
  and the application's name. A taskbar runs along the bottom of the
  screen, and windows, cleaned-up desktop icons and menus stay above it:
  - **Start**, at its left, opens the Start menu (so does CTRL+ESC, where
    the browser lets the key through): About This Computer; Programs, the
    applications in the Applications folder; Documents, the documents you
    opened this session (the last 15, by name); Settings, holding Control
    Panel (the control panels), Taskbar & Start Menu... and Show Balloons
    or Hide Balloons; Help;
    Run...; Empty Trash… and Reset PRAM…; then Log Off <name>... (when the
    host passes `userName` to the desktop) and Shut Down.... Its banner
    is Windows 98's own "Windows98" bitmap under every scheme. Its items
    take Windows 98's letters (Programs P, Documents D, Settings S, Control
    Panel C, Taskbar & Start Menu... T, Help H, Run... R, Log Off L, Shut
    Down... u), so a letter in the open menu runs its item. There is no
    Favorites or Find: Classicy keeps no favorites, and its Finder has no
    search.
  - **Shut Down...** asks what to do over a dimmed screen, as Windows 98
    did: **Stand by** darkens the screen until you press a key or click;
    **Shut down** closes your programs and shows "It's now safe to turn off
    your computer." until a key or a click starts a fresh session;
    **Restart** closes your programs and starts that session at once, the
    startup screen and all. Your settings and files are kept (Reset PRAM…
    is what clears them), and the dialog opens on your last choice. It
    carries Windows 98's own Shut Down icon and a Help button, which opens
    Help Topics beside it.
  - **Run...** opens a program by its name, a file or folder by its path
    (`Macintosh HD:Documents:Read Me.txt`; `\` works too, and the case
    does not matter) or a web address in the browser, remembering what you
    ran in its drop-down; Browse... picks a file; a name it cannot find
    gets Windows' "Cannot find the file" message.
  - **Log Off <name>...** asks "Are you sure you want to log off?" over
    the dimmed screen; Yes closes your programs and hands over to the
    host's `onLogOff`, or starts a fresh session without one.
  - **Quick Launch**, beside the Start button, as Windows 98 installs it:
    small buttons for the Finder (a window on the startup disk), Show
    Desktop (it minimizes every window; a second click brings them back)
    and each app you mark with `showInQuickLaunch` on its `ClassicyApp`,
    each named in a tooltip. Toolbars ▸ Quick Launch in the taskbar's menu
    hides it and shows it again, and the choice is kept.
  - **A button for each open window** (not for dialogs, palettes or
    secondary windows such as Finder Preferences and About This Computer),
    in the order the windows opened, the active window's pressed. The Start
    button says "Click here to begin." in a tooltip; press it and drag into
    the menu to choose an item where you let go (let go off the menu and it
    closes); right-click it for Open and Explore, which open the
    Applications folder Start ▸ Programs lists. Clicking a
    button activates its window, minimizes it when it is already active,
    and restores it when it is minimized (let go off the button and
    nothing happens); right-clicking it opens the
    window's pop-up menu; a title cut short shows whole in a tooltip; and
    a file dragged from a folder and held over a button brings its window
    up for the drop, while a file let go on a button is not dropped and
    Windows 98's "You cannot drag an item onto a button on the taskbar."
    message, under its stop sign, explains why. When an application in the background puts up a
    message while you are working elsewhere, its message waits behind your
    window and its button flashes (three times, then it stays highlighted)
    until you switch to it, as Windows 98 did. When too many windows are open for the buttons to
    fit, they shrink to their icons and show a row at a time, with small
    up and down arrows at the right to move between the rows.
  - **Size the taskbar** by dragging its inner edge (the edge facing the
    desktop, where the pointer turns into the size arrows): a top or
    bottom taskbar grows a row of window buttons at a time, up to half the
    screen, and a side taskbar widens in pixels, from the Start button's
    width to half the screen. Each edge keeps its own size.
  - **From the keyboard**: CTRL+ESC then Escape leaves the focus on the
    Start button, and Tab moves on to Quick Launch, the window buttons and
    the notification area, one stop each; the arrow keys, Home and End move
    within each, Enter or Space presses the button, and Shift+F10 opens a
    notification icon's menu.
  - **The notification area**, at its right, holds the Control Strip's
    modules as icons (Sound, Screen Saver, Appearance, and any module your
    app registers): a click opens a module's control or its menu, a
    right-click its menu, a double-click its control panel (the menu's
    bold item), and its name shows in a tooltip. The volume icon reads
    "Volume" ("Volume (muted)" while muted), as Windows 98's did; a click
    opens its slider, and a right-click its menu, Open Volume Controls,
    which opens the Sound control panel (Windows 98's second item, Adjust
    Audio Properties, has no panel of its own here). The menu bar
    extensions an app adds sit beside them as icons alone, never text (an
    extension without an icon shows Windows' generic program icon), and
    answer the same clicks and show their names the same way, then the
    clock, in Windows'
    `4:37 PM` (or `16:37` with the 24-hour clock), the date in its
    tooltip; a double-click on it opens Date & Time. The Control Strip
    control panel chooses which modules show; Windows draws no Control
    Strip.
  - **Right-click the taskbar** for Toolbars ▸ Quick Launch, Cascade
    Windows, Tile Windows Horizontally (one above another) and Tile
    Windows Vertically (side by side), Minimize All Windows, then Undo
    Cascade, Undo Tile or Undo Minimize All to put the windows back (Undo
    Minimize All goes once you open or switch to another window), and
    Properties; right-click the clock for Adjust Date/Time first.
  - **Taskbar Properties** (the taskbar menu's Properties, or Start ▸
    Settings ▸ Taskbar & Start Menu, the Control Strip control panel under
    Windows' name) offers Always on top (off, windows cover the taskbar
    until you click it, and a maximized window takes the whole screen), Auto hide (it slides off its edge, leaving a thin
    strip, and slides back when the pointer reaches that edge), Show small
    icons in Start menu (small icons and no banner) and Show Clock, applied
    on OK or Apply, above them Windows 98's own preview picture, which
    shows each choice as you check it; its Start Menu Programs page's Clear empties Start ▸
    Documents and the Run history. Like a file's Properties sheet, it
    starts on its selected tab (ENTER is OK, ESC Cancel) and carries the
    "?" caption box, whose What's This? describes each check box.
  - **Drag the taskbar** by an empty part of it to the top, left or right
    edge of the screen, or back to the bottom; at a side its buttons stack.
    Windows, maximized windows, desktop icons and menus keep clear of it
    wherever it is, and it stays where you leave it.

  The Minimize button sends a window to its taskbar button, and the next
  window on screen takes the focus; an application's palettes leave the
  screen with its last window and come back with it.
- **Its layout.** The grow box at the bottom right, menus that stay open until the next click, cascading menus that
  open and close on Windows' 400 ms time-out (a contextual menu's on hover
  too), Windows' menu keyboard (the arrow keys through the menus and across
  the menu bar, Home and End, Return and Space, a letter jumping to its
  item, Escape a level at a time, an open contextual menu included; the
  Mac packages' menus take Return alone), stopping on dimmed items as
  Windows' does, Shift+F10 and the Application key opening the focused
  item's contextual menu (in a folder window or on the desktop, the
  selected item's, opened at the center of its icon), Finder's item menus leading with Open, their
  default item, as Explorer's do (the Mac packages' keep the Mac Finder's),
  Explorer's commands in Finder's menus (a folder window's File menu Open,
  New, Create Shortcut, Delete, Rename and Close; its View menu Large Icons,
  Details, Arrange Icons by Name, Type, Size or Date and Line Up Icons; the
  same, with New, on a right-click in its white space; an item's menu Open,
  the commands its application adds, Create Shortcut, Delete and Rename;
  an extension's Properties, its control panel, which a double-click opens
  too; an app's and a drive's desktop icon leading with Open), Create
  Shortcut making a "Shortcut to Plan.txt" ("Shortcut (2) to Plan.txt" on a
  clash) beside each item, selected, with the arrow on the desktop, and
  asking Windows 98's "Windows cannot create a shortcut here. Do you want the
  shortcut to be placed on the desktop instead?" for a drive, the Trash or an
  item of a folder that takes none, a shortcut opening what it points at, or
  saying "Problem with Shortcut" when that is gone, New making a
  "New Folder" ("New Folder (2)" on a clash) or a "New Text Document.txt"
  (SimpleText's) where the menu was opened and its name edited at once, in
  either view and on the desktop, F2 renaming in both views and on the
  desktop, every Delete (the menus, the Delete key, Ctrl+Backspace, a drop on
  the Trash) asking Windows 98's "Confirm File Delete" first, names refusing
  \ / : * ? " < > | in Windows 98's words, and the file dialog's New Folder
  offering "New Folder" (or its first free number), Properties last on
  every item's, drive's, app's and the Trash's menu and in the File menus,
  and on Alt+Enter and an Alt double-click, opening Windows 98's property
  sheet (the General page: the icon and name, renamed there, Type, Location,
  Size, a folder's Contains, Created, Modified and the Read-only and Hidden
  attributes, with OK, Cancel and Apply; a drive's used space; a multiple
  selection's "2 Files, 1 Folders", "All of type …" and "All in …"), the
  empty desktop's Properties opening the Appearance control panel on its
  Desktop tab, a file no program opens asking Open With ("Click the program
  you want to use to open the file 'data.bin'.", the programs that open
  files, "Always use this program to open this type of file"; the item's
  first command then reads "Open With…"), the extension of a file a program
  opens hidden ("Read Me.txt" shown as "Read Me", in both views, on the
  desktop and in the sheet; a rename keeps it; Finder Preferences' "Hide
  file extensions for known file types" shows them again), and the Type
  column and the sheet naming types as Windows 98 does ("File Folder",
  "Text Document", "Local Disk", "Shortcut"), Cut, Copy, Paste and Paste
  Shortcut for files and folders (an item's menu Cut and Copy, an item in
  the Trash Cut alone; a folder window's Edit menu Cut Ctrl+X, Copy Ctrl+C,
  Paste Ctrl+V and Paste Shortcut; Paste and Paste Shortcut on a
  right-click in a folder's or the desktop's white space; the keys
  themselves in a folder window and on the desktop, a name being edited
  keeping its own), a cut item drawn dithered until it is pasted, cut or
  copied again or Escape cancels it, a Paste moving the cut items into the
  folder or copying the copied ones ("Copy of Plan.txt", "Copy (2) of
  Plan.txt" when the name is taken), the pasted items selected where the
  menu was opened, and Paste Shortcut making "Shortcut to Plan.txt", a drop
  into an inactive folder window activating it, a drag with the right
  button ending in Windows 98's menu (Move Here, in bold, Copy Here, Create
  Shortcut(s) Here and Cancel; Move Here and Cancel over the Recycle Bin),
  Ctrl held as the button comes up copying the dragged items and Ctrl with
  Shift making shortcuts to them (in their own folder too), the pointer
  during a drag the arrow over everything, the no-drop sign where nothing
  takes the drop and the arrow with a plus or the shortcut curl while a
  copy or shortcuts would be made, a folder window scrolling under a drag
  that rests near its edge (or over its scroll bar), a folder row under a
  drag drawn as a selected one, and an application's, drive's or the
  Recycle Bin's desktop icon dragged as an outline while it stays where it
  is, which only the desktop takes and Escape takes back,
  an access key on every menu title, menu item, label of a control and
  push button (the first free letter of its text, underlined, unless the
  app gives it one; OK and Cancel take none, as Enter and Esc reach them;
  a tab only one the app gives it), the bundled apps' menus and message
  boxes carrying Windows 98's own letters (&File, Cu&t, &Copy, &Paste,
  Select &All, &Yes, &No, &Retry): Alt and a title's letter opens its menu,
  a letter in an open menu chooses its item, Alt pressed alone (or F10)
  takes the menu bar, and Alt and a control's letter moves to it (clicking
  a check box, option button or button, choosing a tab), ahead of any
  Alt shortcut of a menu item, keyboard shortcuts spelled as Windows' menus
  spell them (Ctrl+Backspace, Alt+Shift+F, Ctrl+X, the Edit menu's Clear
  Del) and answering to Ctrl alone, so the Windows key with a letter or a
  period runs nothing, the bundled applications' shortcuts the user's to
  change in a Keyboard control panel (its Shortcuts tab lists each
  application's commands with their keys, a Change… button for each and
  Reset; the Mac packages list no such panel and keep every application's
  own keys), an empty submenu showing a dimmed
  "(Empty)", desktop icons from the top left, as Windows laid them, their
  labels wrapped within the 75-pixel icon spacing, as many whole lines as
  fit, the last ending in an ellipsis, unless the icon has the focus (so a
  large scheme's labels stay on the screen), a
  window's scroll bars kept where its content fits, a dragged scroll box
  that snaps back, the document with it, when the pointer strays well away
  from its bar (more than eight bar widths to the side or two past its
  ends) and follows again when the pointer returns, and the Open and Save
  boxes as titled, movable dialogs showing one folder at a time under a
  pop-up that runs the path upward (Windows' Look in), its items flowing in
  columns as Windows' list view does in List mode (scrolled sideways, Left
  and Right moving a column), Save As opening with the file name selected,
  folders listed before files in the Finder's windows (last when a list's
  sort runs down, as Explorer's did), the icon view's selection keys as
  Explorer's (Shift-click and Shift with an arrow selecting the icons in the
  rectangle between the anchor and the item, Ctrl-click adding or removing
  one item, Ctrl+Shift-click adding or removing that rectangle without
  losing the rest, Home, End, Page Up and Page Down selecting, a letter
  typed again stepping to the next item starting with it, F2 renaming,
  Space selecting the focused icon and Ctrl+Space adding or removing it,
  Enter alone opening, and Tab stopping at one icon of the view, the one
  last clicked or moved to), the icon view's mouse as Explorer's (an icon
  selected as the button goes down; a click on one icon of several selected
  leaving it alone selected; dragging any selected icon carrying them all,
  out to a folder or around the window; a right-click on an unselected icon
  selecting it, and on empty space clearing the selection), a selection
  rectangle in the list view too (dragged from below the last row, the rows
  it touches selected), either view's rectangle adding to the selection with
  Shift and toggling what it touches with Ctrl, scrolling the window when
  dragged past its edge, and taken back with Escape, the desktop's icons
  selected as Explorer's desktop selects them (Ctrl-click adding or removing
  one icon without losing the rest, Shift-click selecting the icons in the
  rectangle between the anchor and the icon, Ctrl+Shift-click adding or
  removing that rectangle, a drag of any selected icon, Ctrl held or not,
  carrying them all, a selection rectangle drawn with Shift adding to the
  selection and with Ctrl toggling what it touches, Space selecting the
  focused icon, Ctrl+Space adding or removing it, Shift+Space extending to
  it, Enter alone opening, and Tab stopping at one icon of the desktop, the
  one last clicked or moved to), dialogs and alerts centered on whole pixels,
  so their one-pixel bevels and glyphs stay sharp, trees driven by the bare
  arrow keys as Windows' tree view is (Right expands a folder or goes into
  it, Left collapses it or goes up to its parent, and Ctrl with an arrow,
  Home, End, Page Up or Page Down scrolls the tree without moving its
  selection; a list view's folders expand on Right and Left too), lists
  keyed as Windows' are (Page Up and Page Down moving the selection to the
  page's last or first row, then a page further; Space selecting a list
  view's row; in a list that takes several items, Ctrl with an arrow
  moving the focus rectangle alone, Ctrl+Space then adding or removing that
  item, and Shift+F8 entering Add mode, where the arrows move the focus
  alone, Space adds or removes an item and Shift with an arrow extends
  without losing the rest, until Shift+F8 again), and help shown as a
  ToolTip: once the pointer rests on a control, just below and right of the
  pointer (moved left at the screen's right edge, above the control at its
  bottom), gone when the control is clicked. The mouse follows Windows'
  conventions too: a right-click on an unselected desktop icon or list row
  selects it first, and one on a selected item keeps the whole selection,
  which its menu then acts on; a pop-up menu opens when the right button
  comes up, its top-left corner at the pointer, with no Help item at its
  head (Mac OS 8's contextual menus lead with one); a list, a table, the Finder's list view and a tree select a row
  as the left button goes down, so a file dragged before it was selected is
  drawn selected; dragging across a list's rows selects them (the list
  scrolls while the pointer is past its top or bottom); Ctrl+Shift-click
  extends from the anchor without losing the other selected items; a
  double-click, Ctrl- or Shift-double-click included, opens every selected
  item; a tab is chosen as the button goes down; an icon dragged by
  itself moves only once the pointer is 4 px from where it was pressed, and
  only the left button drags (the middle button does nothing); and Escape
  takes back a drag in progress: a split view's divider, a slider's thumb,
  an icon or a column edge goes back to where it was.
- **Its windows.** Windows maximize: the Maximize button fills the screen
  above the taskbar with the window's frame off the screen, the maximized
  window neither moves nor sizes and shows no size grip, Restore returns it
  to the size and place it had (after a reload too), and a double-click on
  the caption maximizes or restores it, as Windows 98 did (palettes, which
  have no Maximize button, do neither), a window that can be minimized but
  not maximized (the Calculator) shows its Maximize button dimmed beside its
  Minimize, as Windows 98 shows the two as a pair, and a window minimized
  while maximized offers Maximize as well as Restore in its pop-up menu.
  Windows size from their frame: dragging any edge of a resizable window's
  frame sizes it from that edge, and dragging near a corner (within a
  caption's height of it, along either edge) sizes it from both of the
  corner's edges, as Windows 98's sizing border does, while a dialog's or
  other fixed window's frame does nothing. Every window has its pop-up
  (system) menu: right-click anywhere in its title bar or its taskbar
  button, press its icon or press ALT+SPACE for Restore, Move, Size,
  Minimize, Maximize and Close (Move and Close on a dialog, Move, Size and
  Close on a palette), each dimmed when it cannot apply, Close in bold with
  ALT+F4; the arrow keys walk the menu and ESC closes it, Move and Size move
  and size the window with the arrow keys until ENTER (ESC puts it back),
  and a double-click on the icon or ALT+F4 closes the window. ALT+F6 goes
  to the program's next window (its palettes included, not its minimized
  windows or a dialog) and ALT+SHIFT+F6 to the previous one. A browser on a
  Windows computer keeps ALT+F4 and ALT+SPACE for itself; on a Mac they are
  Option+F4, Option+F6 and Option+Space. Each caption button names itself (Minimize,
  Maximize or Restore, Close) in a tooltip when the pointer rests on it, as
  Windows 98 did. Every dialog and message box has a title (its
  application's name when it has none of its own; an About box reads "About"
  and the name) and a Close button, which cancels it (a message box with
  only an OK takes OK), and moves by its caption, error messages included; a
  Yes/No question, which has no Cancel, shows its Close dimmed, and ALT+F4
  leaves it open, as Windows' message boxes do. A dialog blocks only its own
  program, as Windows 98's do: the program's other windows cannot be
  clicked (a click there beeps and brings the dialog back), while other
  programs, the desktop, the taskbar and the Start menu keep working; error
  messages and the system's own dialogs (Shut Down, Log Off, emptying the
  Recycle Bin, Reset PRAM) still block the whole screen, and Run blocks
  nothing. When the screen gets smaller, every window that would fall off
  it moves back onto it, above the taskbar. A window moves and sizes
  with the left mouse button only, and ESC during a move or a resize puts
  the window back where it was. A window opened again (a folder, a
  document) comes back scrolled where it was left. A dialog whose controls
  have help shows the "?" button beside Close, which starts What's This?.
- **Its desktop**, which works as Explorer's did. Right-clicking empty
  desktop shows Arrange Icons, Line Up Icons, Paste, Paste Shortcut, New and
  Properties, and Ctrl+X, Ctrl+C and Ctrl+V cut, copy and paste its icons'
  files. The right button draws a selection rectangle too, its menu
  appearing when the button comes up; Shift adds the icons the rectangle
  covers to the selection, Ctrl toggles them, and ESC takes the rectangle
  back. The arrow keys, Home and End move between the icons, Ctrl moves the
  focus without selecting, and Space selects. A file dragged from the
  desktop onto a folder is moved, copied with Ctrl, or made a shortcut with
  Ctrl+Shift (the right button's drag offers the three in a menu), and the
  folder's window comes forward. Icons keep Windows 98's 75-pixel spacing
  in every scheme, as Windows 98 did; a large scheme's labels show the
  whole lines that fit in it (one, in the extra large ones), the last
  ending in "...", until the icon is selected.
- **Its folder windows' status bar.** A folder window ends with Explorer's
  status bar in place of the Finder's header: "5 object(s)" ("plus 1
  hidden" while hidden items are left out), "2 object(s) selected" while
  some are, their files' size and "My Computer".
- **Its Help menus.** Each window's Help menu leads with Help Topics,
  which opens the Help Topics browser, as Start ▸ Help does, then What's
  This? (Shift+F1), and ends with "About" and the program's name (its
  access key A). It has no Show or Hide Balloons and Option+H does nothing,
  since Windows 98's tooltips always show; Start ▸ Settings keeps the
  switch.
- **Its documents**, kept as Notepad and Explorer kept them. SimpleText
  asks before a changed document closes, with Notepad's own message box
  ("The text in the Letter.txt file has changed." / "Do you want to save the
  changes?", or "the Untitled file" for a new one): Yes saves it (a new one
  through Save As) and closes, No closes without saving, Cancel keeps it
  open; its document windows are titled "Untitled - Notepad", the
  document then the program, as Notepad's are, and every program's File
  menu ends with a separator and Exit where Mac OS has Quit (a folder
  window's ends with Close); no window has a Special menu: Empty Recycle
  Bin is on the Recycle Bin's own menu, and Empty Trash and Reset PRAM are
  in the Start menu; its close box, File ▸ Close
  and Exit all ask, Exit once for each
  changed document. Opening a document or folder that is already open
  brings its own window to the front, from Finder or the desktop. A
  plain-text document comes back with the caret and the scroll position it
  was closed with. And File ▸ Open… and Save answer to Ctrl+O and Ctrl+S,
  instead of the browser's Open and Save Page. The Mac packages keep
  SimpleText as it was.
- **Its text**, edited as Windows 98 edited it. A double-click selects the
  word and the spaces after it, never the comma or the line break that
  follows. The Edit commands act on a field of the active window only, so
  Delete chosen in one window never deletes a word selected in another.
  The Edit menu is Notepad's: Undo (dimmed with nothing to undo), Cut,
  Copy, Paste, Delete (Del, in place of Clear) and Select All, Cut, Copy
  and Delete dimmed while nothing is selected. And a right-click on any
  text field, a combo box's or a spinner's included, shows its own menu,
  Undo, Cut, Copy, Paste, Delete and Select All, at the pointer, keeping
  the selection; Shift+F10 or the Application key opens it at the field's
  center. The Mac packages keep their text fields as they were.
- **Its wizards and Help.** An assistant is a wizard: "< Back" and
  "Next >" push buttons (Alt+B, Alt+N) in place of the page arrows and the
  page number, Back dimmed on the first page and Next on the last, standing
  together before the page's own Finish and Cancel, on a ButtonFace page
  ruled off by etched lines under its title and above its buttons, as
  Windows 98's wizards are. The Help topic window (a topic chosen in
  Help Topics, such as "Using Help") reads as a WinHelp topic: cream (InfoWindow) behind the title and
  the text, both in the system font at 8 point, a black line under the
  title, and green jumps (the Colors tab's Help ▸ Jump text). It is a
  window you can size, and Help Topics, Back and Options (Alt+T, Alt+O)
  stand in a row above the topic: Back shows the previous page, and
  Options ▸ Copy puts the page's text on the clipboard. Help Topics opens
  WinHelp's "Help Topics" dialog: its Contents tab lists the help topics in
  books, and Display (or a double-click, or Return) shows the chosen topic,
  Open and Close open and close a book, and Cancel or Escape closes the
  dialog. The Help menu's own topic is "Using Help": point to an item for
  its ToolTip, or use What's This?. What's This? (Shift+F1) turns the
  pointer over the active window into the arrow with a question mark; then
  a click on a control shows what it does in a cream pop-up with a shadow,
  and Escape, a click outside the window or Shift+F1 again leaves the mode.
  F1 shows the same pop-up for the control that has the focus, or opens
  Help Topics where there is none; right-clicking a control with help that
  has no menu of its own offers What's This? (Alt+W). In
  HyperCard's editor, an armed part tool shows as a latched toolbar button,
  and Escape disarms it before it deselects a part. The Mac packages keep
  their pager, their fixed Help window, their "About Help" topic and their
  tools as they were.
- **Its ToolTips and status bar.** ToolTips keep Windows' timing: half a
  second's rest shows one, it goes after five seconds or when the control
  is clicked, and moving straight on to the next control shows its ToolTip
  a tenth of a second later; a window that is not the active one shows
  none. A toolbar button that shows only a picture is named by its
  ToolTip, whether or not Balloon Help is on; a desktop icon's ToolTip gives
  its name and description in plain text, on two lines; the rich text
  editor's toolbar buttons (Bold, Italic, Undo…) show ToolTips too. A menu
  item's help goes to the window's status bar while the item is
  highlighted, as WordPad's does, never into a balloon beside the menu, and
  an unavailable item can say why it is unavailable. The Mac packages keep
  their balloons as they were; the rich text editor's toolbar buttons show
  them a help balloon now, where they showed unstyled text.
- **Its menus, message boxes, colors and pointers.** A menu command runs
  the moment you choose it, with no flash and no wait. Empty Trash and
  Reset PRAM read without an ellipsis, as Windows writes a command that
  only asks first. A Return held down from the command that raised a
  message box no longer closes the box: it waits for a new press. A message
  box's Help button is a push button reading "Help", as wide as OK and
  Cancel, last in the row. The startup screen shows no row of extensions.
  The Appearance Manager's Colors tab names the colors as Windows' Display
  Properties does: 3D Objects, Selected Items, Window and Desktop, and
  Button Highlight, Button Light, Button Shadow, Button Dark Shadow and
  Window Text for the colors Windows derived from them. Shortcuts in the
  Finder's windows, in either view, carry the shortcut arrow over their
  icon, as on the desktop. And the pointer is Windows' arrow over list and
  tree rows, sliders, the tab and pager arrows and the color swatches (the
  hand stays on links), the two-headed sizing pointer over a split view's
  divider, also while it is dragged, the hourglass while Windows starts and
  the arrow with the hourglass while a PDF loads. The Mac packages keep
  their menus, dialogs, labels and pointers as they were.
- **Its look**, one stylesheet in the package layer:
  - windows: the four-ring frame, the title bar's gradient with the window's
    icon and bold title at the left and the Minimize (Classicy's collapse),
    Maximize (zoom; Restore while the window is zoomed) and Close buttons at
    the right (the one of Minimize and Maximize a window lacks embossed
    beside the other), the gray inactive bar, the sunken client edge, the size grip,
    the three-ring fixed frame with no sizing border on dialogs and on any
    window that cannot be sized (the control panels, the About windows, the
    Calculator), dialogs on a flat face with the title and Close alone in
    their caption (no icon, no Minimize; an unavailable Close embossed),
    palette windows with their title in the small caption font and an
    11 x 11 Close alone, each scheme's caption font, caption height and
    caption buttons (their marks centered, and twice their size in the
    large schemes' buttons), each scheme's sizing border (wider, and High
    Contrast Black's yellow, in the large High Contrast schemes),
    a modeless dialog's frame flattened to a plain ButtonFace box;
  - the Finder's icon view: a label being renamed in the list view's edit
    box (WindowText on white in a one-pixel black border; a name renamed in
    the details view or on the desktop alike), a drag across
    empty space (in the list view too, and on the desktop, over its icons)
    drawing the dotted selection rectangle inverted over what lies under it,
    as Windows XORed it, nothing drawn until the pointer moves, and
    the dotted focus rectangle on the focused icon's label alone (in icon
    views and on the desktop), never around every selected label;
  - menus: each window's menu bar a flat band under its title bar, 19
    pixels in Windows Standard and taller in the large schemes, its titles
    in the scheme's menu font,
    as Windows 98 draws one, its titles plain under the pointer and sunken
    while their menu is open or the keyboard is on them (ALT or F10, then
    the arrows), the title's text a pixel down and right as a pushed
    button's, an unavailable title embossed, and an inactive window's
    titles grayed, unembossed, as Windows 98 SE grays them; raised pull-down and contextual menus with an
    inverted highlight and embossed dimmed items (one item highlighted at a
    time: the keyboard's, while the arrow keys moved it last, the
    pointer's otherwise), etched separators, the access key's letter
    underlined in every title and item (in a control's label, a push
    button and a tab too), the
    default item (the command a double-click runs: Open, first in every
    Finder item's and desktop icon's menu) in
    bold and a round bullet at the chosen item of an option group (the
    Finder's View as Icons and View as List), where the Mac packages draw a
    check, and one Help menu, last, whatever is focused: an application's
    own Help items join it after a separator (WIG Ch.7 "The Help Menu",
    p.99), so a Finder window adds no second Help title;
  - the taskbar: a 27-pixel bar with Windows 98's one-row edge along its top;
    the Start button raised, its label bold beside Windows 98's flag
    (Explorer's own 16-pixel bitmap), pushed in while the Start menu is
    open; a button per window,
    160 pixels wide at most and sharing the bar evenly when it fills, the
    active window's pushed in over a checkered face with its title in bold,
    a flashing one in the scheme's highlight color;
    and the notification area in a sunken pane, its icons flat and the
    clock at its right end, as Windows 98 drew them;
  - the Start menu, sitting on the taskbar's top edge in one raised frame
    around its banner and its items: the banner Windows 98's own bitmap
    down its left side, "Windows98" reading upward at its foot over its
    dithered navy and blue, the navy carried up to the menu's top as
    Windows 98 painted it, the same in every color scheme (a package
    registering no banner art draws the Start menu color family's
    navy-to-blue strip with the layout's text instead), the first level large 32-pixel
    icons on 32-pixel rows, and Programs, Settings and Control Panel
    ordinary menus with small icons; a notification icon's menu is an
    ordinary menu, and its panel (the Sound volume slider) sits in the same
    raised frame, both drawn whole on the taskbar's top edge;
  - controls: 23-pixel push buttons with the default button's dark ring and
    the dotted focus rectangle, 13-pixel checkboxes, 12-pixel radio buttons,
    sunken text fields and lists, pop-up menus with their drop-down button,
    rectangular tabs on a raised panel, the block progress bar, etched group
    boxes, trackbar sliders, raised placards and bevel buttons, flat
    toolbar buttons (raised in the Windows 95 scheme), image
    wells that mark their set value with a solid border, the text color
    outside the button highlight, inside the sunken edge, a list of check
    boxes (a list an app gives check boxes) with the flat check box nested
    controls take before each item, the checked items otherwise plain, and
    meters whose warning ranges carry a pattern as well as their color (a
    dotted stipple when the value leaves the ideal range, a checker when it
    is far from it), so they read in black and white too;
  - scroll bars: an arrow at each end on a checkered track (a solid one in
    the scheme's Scrollbar color in the schemes Windows fills so), a raised scroll
    box, the paged side of the track inverted while the mouse holds it, an
    arrow embossed (disabled) at the end of its travel (the up arrow at the
    top of a document, the down arrow at its bottom), the bars kept in an
    inactive window and drawn, disabled, where the content fits; a split
    view's split box (where an app lets a view be split) a raised box at
    the end of the scroll bar, and its split bar flat, drawn in the
    halftone while it moves;
  - the desktop: icons with plain labels that take the highlight when
    selected, a selected icon blended with a 50% dither of the highlight
    (as Explorer drew it) on the desktop, in icon views and in the Finder's
    list, a shortcut's arrow overlay drawn over the whole icon with its
    label upright, ToolTips in place of balloon help, and the Appearance
    Manager under the same bevels;
  - a window that is not the active one shows its selections as Explorer
    did: a tree's, a list's and the Finder's selected items in the button
    face color with plain text, their icons unblended and no focus
    rectangle (a list box keeps its highlight, as Windows' list box did);
  - message boxes and input dialogs no wider than 415 px, the largest
    secondary window the Windows Interface Guidelines allow, a message box's
    buttons centered, as Windows centers them (a dialog's OK and Cancel
    stay at the right);
  - the HyperCard editor's selection handles as squares of the highlight
    color ringed in the highlighted text color, as Windows drew handles.
- **Its knobs**, in the Appearance Manager's Options tab: the title-bar
  buttons' width and height, the gap before Close and the gap under the
  bar; the progress bar's block width and gap; the height of single-line
  fields and of pop-up menus (21 px each, Windows' edit and combo box
  height, which a larger UI font raises on its own) and of tabs; the
  desktop labels' text-shadow offset (1 px; 0 removes the shadow, which
  stock Windows 98 drew only with the Active Desktop); raised toolbar
  buttons (Windows 95's, 1; Windows 98's flat ones, 0); and a solid scroll
  track (1 where the scheme's ButtonHilight is not its Window color, as
  Windows fills the track with the Scrollbar color then; 0 the checker).
- **High Contrast.** The four High Contrast schemes, in three sizes, and,
  when the browser forces colors (Windows' own High Contrast setting), the
  whole look drawn in the user's system colors rather than lost: every
  bevel an outline, every glyph kept, the wallpaper hidden.
- **Windows theme files.** Load Theme… in the Appearance Manager reads a
  Windows `.theme` file (Plus! for Windows 95, Windows 98's Desktop
  Themes) while Windows 98 is the active package: its colors, metrics and
  fonts become a custom theme, a missing caption gradient taking its base
  color, its wallpaper kept by name when one of that name is installed.
- **Disabled toolbar images** embossed, as Windows draws them: the image's
  dark pixels in the scheme's ButtonShadow over a ButtonHilight copy one
  pixel down and right.
- **Windows 98's sounds**, `windows98`, Windows 98 Second Edition's own
  WAVs from its CD, played where Windows 98's default sound scheme played
  them: The Microsoft Sound at startup, Ding for the beep and for a click
  outside a modal window (the Default sound), Chord when an alert box opens
  (Asterisk, Exclamation and Critical Stop), Notify for new mail and Recycle
  when the Trash is emptied (Empty Recycle Bin). The Sound tab offers the
  eight short sounds of Windows' Media folder as the alert sound, Chimes,
  Chord, Ding (the default), Logoff, Notify, Recycle, Start and Tada; once
  the user picks one, every alert plays it. Like the scheme, the package
  plays nothing on opening, closing, maximizing or minimizing a window or on
  a menu (no interface feedback).
- **Its fonts**, two recreations of MS Sans Serif 8 pt, the bitmap font
  (`sserife.fon`) Windows 98 drew its interface in and no browser loads,
  each in regular and bold, at 11 px, which the user picks between per
  font in the Appearance Manager's Fonts tab:
  - `"R95 Sans Serif"`, the family every theme names first: Windows 95's
    own `SSERIFE.FON` bitmaps as [R95 Fonts](https://github.com/React95/R95-fonts)
    (React95) converted them, rebuilt by the package's
    `bin/convert-r95-font.ts` so it draws pixel for pixel at 11 px, with
    GDI's overstruck bold, and without the look-alikes R95 puts where the
    original font drew nothing (`…` as `.`), which the next family draws.
    The bitmaps are Microsoft's; its notice, `r95-readme.txt`, ships beside
    the faces in `src/assets/fonts/`.
  - `"Pixelated MS Sans Serif"`, every theme's second family: 98.css's
    pixel-for-pixel recreation, lou's FontStruct "MS Sans Serif" and "MS
    Sans Serif Bold", licensed
    [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) (not
    the Unlicense: its readme and license files ship beside the faces, in
    `src/assets/fonts/`).

  The stylesheet draws them unsmoothed, as Windows drew its bitmap face.
  Microsoft Sans Serif, Tahoma and Arial follow them in the stack;
  monospaced text names Fixedsys, Lucida Console or Courier New, which the
  host supplies.
- **Windows 98's icons and system art**, Windows 98 Second Edition's own,
  read from its CD (every file's source is under the README's "Asset sources", and
  `docs/windows98-asset-inventory.md` in the repository maps every key):
  the files, folders, drives, control panels and programs in their 32 px
  images with their own 16 px ones (shell32's folder, the hard disk, My
  Computer, Notepad, Display, the message box icons, …), Internet Explorer
  5's toolbar buttons, Web View's sky behind About This Computer, the Start
  button's flag as the Apple menu's title, the Recycle Bin as the Trash,
  the shortcut overlay as the alias badge, the About box's Windows logo as
  the startup and About logo, and the open and closed folders of the Open
  and Save boxes. Where Windows 98 had no icon for a thing it shows its
  generic (a system folder a plain folder, a DVD the CD-ROM drive);
  Classicy's own glyphs and brands keep the core's. The glyphs Windows drew
  in the scheme's colors (the caption buttons' marks, scroll arrows, check
  marks, radio dots, menu arrows) stay drawn from theme tokens, so every
  color scheme draws them in its own colors.
- **Windows 98's names.** The bundled apps show as Windows 98 called the
  same job: Windows Explorer (the Finder, with Explorer's icon), Notepad,
  Display, Sounds, Date/Time, Taskbar & Start Menu, Windows Help, Media
  Player, Imaging and Internet Explorer, with Windows 98's descriptions in
  their desktop ToolTips; HyperCard shows as ToolBook, Asymetrix's
  authoring tool for Windows (the PDF viewer and Drive Setup keep their
  names, with tips that start with a verb); the Trash shows as the
  Recycle Bin and the startup disk as My Computer, each with Windows 98's
  own tip, and another disk's tip reads "Shows the files and folders on
  this disk." The Recycle Bin is named so everywhere: its window's title,
  Empty Recycle Bin (B) on its menu and the Special menu, Delete's
  question ("…to the Recycle Bin?") and its Properties. Opening My
  Computer opens its window, as Windows 98's: the disks, each opening its
  own window, and Control Panel, whose window holds Date/Time, Display,
  Keyboard, Screen Saver, Sounds and Taskbar & Start Menu (the control
  panels the host has mounted), each opening its panel, with Explorer's
  status bar (a panel's description when it is selected). Its menu is
  Open and Properties (About This Computer, Classicy's System Properties).
  Inside My Computer, and wherever else a disk is named (Explorer's
  titles, Properties, the file dialogs, Find), the startup disk is named
  as Windows 98 names a fixed disk: "(C:)" until the user names it, then
  "Name (C:)" (the package's `startupDiskName`, exported as
  `WINDOWS98_STARTUP_DISK_NAME`). The user renames it in the name field
  of its Properties (its desktop icon is My Computer); the name is kept on the
  drive, moves no path and survives a package switch, and a host's
  `defaultFileSystem` that names its disk otherwise keeps that name.
  Windows 98 SE drew these windows as Web pages by default; they show the
  classic style's Large Icons here, and leave out Printers, Dial-Up
  Networking and Scheduled Tasks. Emptying it asks
  Windows 98's own question ("Are you sure you want to delete these 3
  items?", Yes and No). Display only: their ids, records, paths and saved
  state keep their own names.
- **Windows 98's document icons.** A text file shows Windows' text
  document, a picture Imaging's document, a movie the video clip and a
  sound the sound clip; a type Windows 98 had no icon for keeps the generic
  page.
- **Windows 98's fatal-exception screen.** When Classicy crashes it shows
  the blue screen in place of the Sad Mac: " Windows ", "A fatal exception
  0E has occurred at 0028:C0011E36 in VXD VMM(01) + 00010E36. The current
  application will be terminated.", its two bullets and "Press any key to
  continue _", in light gray on blue. A click or any key restarts.
- **Windows 98's cursors**, `USER.EXE`'s own, at their own hotspots: the
  arrow, the hourglass (Busy), the pointing hand (Link Select, the PDF
  viewer's pan tool), the I-beam and the cross (drawn black: every pixel of
  theirs inverted the screen, which a CSS cursor cannot), and the four
  two-way size arrows, which also stand in for the one-way ones Windows
  never had, Help Select, the arrow with a question mark, while What's
  This? is on, Unavailable, the slashed circle, over a place a dragged file
  cannot go, and Working in Background, the arrow with a small hourglass,
  while a PDF loads. The size grip shows the diagonal one, as Windows' did,
  and keeps it while it is dragged; a window being moved shows the arrow.
- **Windows 98's wallpapers and desktop patterns**, offered in the
  Appearance Manager's Desktop tab (its Patterns pop-up) while Windows 98 is
  active: the nineteen wallpaper bitmaps of Windows 98 Second Edition (Black
  Thatch to Waves, Clouds, Setup), every pixel kept, and the nineteen
  desktop patterns its `shell.inf` lists (Bricks to Waffle's Revenge, each
  labeled "… Pattern"), drawn as Windows drew them, black over the scheme's
  desktop color, so a pattern follows every scheme. The desktop draws its
  picture whole pixels, and the Desktop tab's preview shows it tiled over
  the desktop color. No theme names one: Windows Standard keeps its plain
  teal desktop.
- **Windows 98's screen savers**, offered under Windows 98 only: Flying
  Through Space, Flying Windows, Mystify Your Mind, Curves and Colors,
  Scrolling Marquee, 3D Pipes and Blank Screen, each a port of its `.scr` on
  the CD with the options its Settings dialog had and the defaults it read
  (Scrolling Marquee's "Where do you want to go today?" among them). They run
  on Windows 98's 55 ms timer tick, draw whole pixels on a canvas and erase
  by drawing in black, as GDI did (Mystify and Curves and Colors with Clear
  screen off draw over the desktop); Flying Windows draws Wingdings' own
  Windows logo; 3D Pipes is drawn with WebGL (black without it). Under
  reduced motion each draws one still frame, and each stops while the page
  is hidden. Blank Screen is the default, since Windows 98 set none.
