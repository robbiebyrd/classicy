# Classicy Example App

A standalone Vite + React application that demonstrates the Classicy component library. It is part of the pnpm workspace and consumes the local `@classicy/classicy` package directly (via the `workspace:*` dependency) — no linking step required.

## Setup

The example app runs against the **locally built** library by default (it resolves `@classicy/classicy` through the pnpm workspace). It can optionally be pointed at the **published npm package** instead (for trying out the example standalone).

### Using the local build

From the **repository root** (this project uses [pnpm](https://pnpm.io/); run `corepack enable` first if needed):

```sh
pnpm install
pnpm preview
```

This starts the example's dev server, which reads the library's and the Appearance Packages' source directly (no build needed; edits show at once). Then open http://localhost:5173 in your browser. The example's production build (`pnpm --filter classicy-example build`) uses the built packages: run `pnpm build:source` first.

The same dev server can be started from this directory:

```sh
pnpm dev   # start the Vite dev server (on the workspace's source)
```

### Using the published package

To point the example at the latest published version of `@classicy/classicy` on npm instead of the workspace build:

```sh
cd example
pnpm run use:published   # replaces the workspace dependency with @classicy/classicy@latest
pnpm dev
```

To switch back to the local workspace build at any time:

```sh
pnpm run use:local
```

## Applications

The example desktop includes the following apps. Click any desktop icon or use the Apple menu to open them.

### Demo
An interactive showcase of every Classicy UI component — buttons, checkboxes, radio inputs, text fields, spinners, pop-up menus, progress bars, balloon help tooltips, tabs, and disclosure sections. Start here to explore what the library offers.

### Browser
A retro web browser powered by the [TimeMachine Web Proxy](https://hub.docker.com/r/robbiebyrd/time-machine-proxy). Fetches archived snapshots of websites from the Wayback Machine and renders them in a Mac OS 8-style browser window with back/forward navigation and a favorites bar.

**Requires the TimeMachine proxy** — see [TimeMachine Proxy Setup](#timemachine-proxy-setup) below.

### News
A news reader that displays historical news entries from a local JSON dataset (`entries.json`). Supports thumbnail and full-article views with pagination.

### EPG
An Electronic Program Guide rendered as a scrollable channel/time grid. Loads program data from a local JSON file and displays show titles, descriptions, and icons in a classic TV guide layout.

### TV
A multi-channel streaming TV player. Displays a scrollable strip of video thumbnails at the bottom; clicking a channel expands it to fill the main area. All streams stay mounted to preserve playback state.

### Pager Decoder
A live POCSAG/FLEX pager message decoder. Connects to a pager index feed, streams decoded messages in real time, and supports filtering by address, source, and message content.

### BlueBox (Infinite Mac)
Embeds [Infinite Mac](https://infinitemac.org) — a browser-based emulator running Mac OS 8.1 on a Quadra 650 — inside a Classicy window.

### SimpleText
A basic rich-text editor backed by the `ClassicyRichTextEditor` component, included from the core library.

### Demo Extension
A background extension with no window: it appears in the startup parade and in `System Folder:Extensions`, and shows a menu bar extension (`ClassicyMenuBarExtension`) whose menu opens Demo.

## Appearances

The app loads Classicy's three Appearance Packages (Platinum, System 7 and Windows 98) and [a converted Kaleidoscope scheme](#a-converted-kaleidoscope-scheme); switch between them in the Appearance control panel's Packages tab. Under Windows 98 the desktop becomes the Windows 98 shell: a taskbar with the Start menu (CTRL+ESC), Quick Launch (where Demo, marked `showInQuickLaunch`, has a button), a button per window, and the status area holding the Control Strip's modules, the Demo Extension's indicator and the clock; windows minimize to the taskbar, maximize to the work area and carry their own menu bars. The app passes `userName="Guest"`, so the Start menu offers Log Off Guest....

### A converted Kaleidoscope scheme

`classicy-appearance-macsolaris/` is a whole Appearance Package that no one wrote by hand. [`@classicy/kaleidoscope-converter`](../packages/kaleidoscope-converter/README.md) made it from macSolaris, a scheme by Norbert Landsteiner (2002) that gives the Mac the look of Sun's Solaris CDE desktop. The app installs the folder as a dependency and imports it once, in `src/app.tsx`, as any host would.

To see it, open the Appearance control panel's Packages tab and choose macSolaris. The folder's own `README.md` says which parts match the scheme exactly and which do not.

Convert it again after Classicy moves to a new minor version, or after a change to Platinum's styles or to the converter. From the repository root:

```sh
pnpm --filter @classicy/kaleidoscope-converter build
pnpm --filter classicy-example convert:macsolaris
```

That also writes `art/`: a PNG copy of each picture the package holds, one for every piece and state of a part, for you to look at. The page draws the pictures inside `styles.js` and `index.js`, so Git ignores the copies.

**What looks wrong.** A rolled-up window: this scheme turns it into a small file cabinet with the title below, and the converter draws part of a second cabinet beside it and no title. The names under icons in a Finder window have a pale box behind them. Where a window paints one of Platinum's grays, as Demo and the Appearance control panel do, it keeps that gray.

**The scheme's terms.** macSolaris is freeware: its author lets anyone distribute it as long as its readme comes with it. The original archive and that readme are in `public/schemes/macsolaris/`, so the built site serves them too. Keep them there as long as the package is here. ("Do not publish" in the package's own `README.md` is about npm.) The archive comes from [Mac Themes Garden](https://macthemes.garden/themes/8ba34a581676-macSolaris).

---

## Desktop state sync (mock backend)

Open the example with `?stateSync=<account>` (for example
http://localhost:5173/?stateSync=demo) to register its desktop state adapter
(`src/stateSync/mockStateAdapter.ts`). It mirrors the desktop state (theme,
windows, icons, settings) to a mock backend the dev and preview servers run
(`mockStateServer.ts`, kept in the server's memory), and at boot restores the
account's copy. Open the same URL in a second browser profile (or a private
window) and the theme and window layout changed in the first are there after
a reload, as a signed-in user's desktop follows them across devices. Without
the parameter nothing is synced. Restarting the server forgets every account.

## TimeMachine Proxy Setup

The **Browser** app requires the TimeMachine Web Proxy to be running locally. A Docker Compose configuration is provided in `timemachine/`.

**Prerequisites:** Docker with Compose support.

```sh
cd timemachine
cp .env.example .env   # review and adjust settings if needed
docker compose up -d
```

The proxy starts on `http://localhost:8765`. Once it is running, open the Browser app and enable the proxy under **File → Settings → Enable TimeMachine Proxy**.

### Configuration

| Variable | Default | Description |
|---|---|---|
| `TIMEMACHINE_PORT` | `8765` | Host port the proxy listens on |
| `LISTENER` | `0.0.0.0` | Bind address inside the container (must stay `0.0.0.0`) |
| `ARCHIVE_TIME` | `20010911000000` | Wayback Machine timestamp to retrieve (YYYYMMDDHHmmss) |
| `URL_PREFIX` | `https://web.archive.org/web` | Archive source base URL |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed origin — must match your dev server address |
| `CACHE_ENABLED` | `true` | Cache fetched pages to disk |
| `HOST_CACHE_DIR` | *(unset)* | Host path to persist the cache; leave unset for a Docker volume |
| `CACHE_CLEAR_TOKEN` | `dev-token` | Token for the cache-clear endpoint — change for shared deployments |

To stop the proxy:

```sh
docker compose down
```
