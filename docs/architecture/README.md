# Architecture

How Classicy works inside, for contributors and coding agents: the rules,
mechanisms and measurements behind the code. The repository root
[`AGENTS.md`](../../AGENTS.md) is the short guide that points here; the
public API a host uses is [`AGENT-REFERENCE.md`](../AGENT-REFERENCE.md).
None of this ships in the npm packages.

- [Overview](overview.md): What Classicy is, its packages, the workspace, the commands and the path aliases.
- [State and events](state-and-events.md): The provider tree, the Zustand store and its reducer, event routing, persistence, the action trust gate, logging and analytics.
- [Apps](apps.md): Writing an app: `ClassicyApp`, manifests, icon surfaces and alias badges, and the Recent Items the kernel records.
- [Windows](windows.md): Window order and focus, placement, drags and resizes, the desktop's box, the keyboard's owner, and the zoom rectangles.
- [Menus and keyboard](menus-and-keyboard.md): Pop-up bevel buttons, the menu frame and placement, menu tracking and keys, keyboard equivalents and access keys, and contextual menus.
- [Controls](controls.md): Balloon Help, schema-driven forms, split views and Classicy's own scroll bars.
- [Desktop and shell](desktop-and-shell.md): The screen saver, the Control Strip, the Notification Manager, the Application Switcher, and selecting on the desktop.
- [Windows shell](windows-shell.md): The Windows 95/98 shell a package's layout asks for: the taskbar, the Start menu, the status area and the shell's dialogs.
- [Finder and files](finder-and-files.md): The shared file system tree, the startup disk's name, Find File, Finder selection, Explorer's commands, drag and drop, and the Trash.
- [Sync adapters](sync-adapters.md): Mirroring the file system and the desktop state to a host's backend.
- [Theming](theming.md): Themes, Appearance Packages, layout declarations, knobs and derivations, assets, app display overrides, and the class vocabulary and cascade.
- [Build](build.md): Tooling, the library builds and their dist checks, styles and assets in the bundles, server rendering, and the published files.

## Section map

Until plan 0021-wkg these sections were all in `CLAUDE.md`. Each keeps its
heading, so a comment or note that cites `CLAUDE.md, "<Section>"` finds it
here.

| Former `CLAUDE.md` section | Now in |
|---|---|
| Project Overview | [`overview.md`](overview.md) |
| Common Commands | [`overview.md`](overview.md) |
| Path Aliases | [`overview.md`](overview.md) |
| Component Hierarchy | [`state-and-events.md`](state-and-events.md) |
| State Management | [`state-and-events.md`](state-and-events.md) |
| Directory Structure | [`state-and-events.md`](state-and-events.md) |
| Creating Apps | [`apps.md`](apps.md) |
| App Manifests | [`apps.md`](apps.md) |
| App Icon Visibility | [`apps.md`](apps.md) |
| Alias Badging | [`apps.md`](apps.md) |
| Window Order & Focus Succession | [`windows.md`](windows.md) |
| Window Drags, the Desktop's Box and the Keyboard | [`windows.md`](windows.md) |
| Zoom Rectangles | [`windows.md`](windows.md) |
| Analytics | [`state-and-events.md`](state-and-events.md) |
| Balloon Help | [`controls.md`](controls.md) |
| Schema-Driven Forms | [`controls.md`](controls.md) |
| Logging & Diagnostics | [`state-and-events.md`](state-and-events.md) |
| Screen Saver | [`desktop-and-shell.md`](desktop-and-shell.md) |
| Split Views | [`controls.md`](controls.md) |
| Scroll Bars | [`controls.md`](controls.md) |
| Pop-Up Bevel Buttons | [`menus-and-keyboard.md`](menus-and-keyboard.md) |
| Menu Frame | [`menus-and-keyboard.md`](menus-and-keyboard.md) |
| Menu Keyboard and Press Tracking | [`menus-and-keyboard.md`](menus-and-keyboard.md) |
| Keyboard Equivalents | [`menus-and-keyboard.md`](menus-and-keyboard.md) |
| Control Strip | [`desktop-and-shell.md`](desktop-and-shell.md) |
| Notification Manager | [`desktop-and-shell.md`](desktop-and-shell.md) |
| Recent Items (Apple Menu Options) | [`apps.md`](apps.md) |
| Find File and search sources | [`finder-and-files.md`](finder-and-files.md) |
| Application Switcher | [`desktop-and-shell.md`](desktop-and-shell.md) |
| Windows Shell | [`windows-shell.md`](windows-shell.md) |
| Contextual Menus | [`menus-and-keyboard.md`](menus-and-keyboard.md) |
| File System: Shared Live Tree | [`finder-and-files.md`](finder-and-files.md) |
| The Startup Disk's Name | [`finder-and-files.md`](finder-and-files.md) |
| Finder Icon View Selection | [`finder-and-files.md`](finder-and-files.md) |
| Desktop Selection | [`desktop-and-shell.md`](desktop-and-shell.md) |
| Explorer's Commands in Finder | [`finder-and-files.md`](finder-and-files.md) |
| Finder Drag and Drop | [`finder-and-files.md`](finder-and-files.md) |
| Selection Rectangle | [`desktop-and-shell.md`](desktop-and-shell.md) |
| Trash | [`finder-and-files.md`](finder-and-files.md) |
| File System Sync Adapters | [`sync-adapters.md`](sync-adapters.md) |
| Desktop State Sync Adapters | [`sync-adapters.md`](sync-adapters.md) |
| Untrusted Action Allowlist | [`state-and-events.md`](state-and-events.md) |
| Theming | [`theming.md`](theming.md) |
| App display overrides (`apps` on a package) | [`theming.md`](theming.md) |
| Vocabulary and cascade | [`theming.md`](theming.md) |
| Build Notes | [`build.md`](build.md) |
