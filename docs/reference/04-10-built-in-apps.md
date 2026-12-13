[Reference index](../AGENT-REFERENCE.md) · §4.10

### 4.10 Built-in apps

**Do NOT mount these yourself** — `ClassicyDesktop` renders all of them
automatically (`FinderAboutThisComputer` is mounted by Finder). Mounting them
as children would double-mount every app. They are listed here so you know
what exists and what the `ClassicyAppManagerProvider` `disable*` props turn
off:

| Component | Purpose | Disable via provider prop |
|---|---|---|
| `Finder` | The Finder (file browsing, trash, Applications) | always on |
| `FindFile` | Find File (the Finder's File ▸ Find…, ⌥F, and the Apple menu): search the file system, and the host's search sources (§11, "Find File") | always on |
| `ClassicyControlPanels` | Appearance, Sound, Date & Time, Drive Setup, Screen Saver, Control Strip, Apple Menu Options and Mac OS Easy Open panels | always on |
| `SimpleText` | Text editor | `disableSimpleText` |
| `HyperCard` | Stack player (+ `HyperCard/Editor/*` authoring UI) | `disableHyperCard` |
| `PDFViewer` | PDF viewer | `disablePDFViewer` |
| `MoviePlayer` | QuickTime movie player | `disableMoviePlayer` |
| `QuickTimePictureViewer` | Picture viewer | `disablePictureViewer` |
| `WebViewer` | Web browser | `disableWebViewer` |
| `Calculator` | Four-function calculator (Apple menu and Applications) | `disableCalculator` |
| `AppleGuide` | Help system extension: a window per open topic (`AppleGuideWindow`) and, under `layout.help.topicWindow` `"winhelp"` (§8), the Help Topics browser (`ClassicyHelpTopics`) while it is open | always on |
| `ClassicyApplicationSwitcher` | The Application Switcher extension: the Application menu's tear-off palette and switching applications from the keyboard (§4.12) | always on (the chord can be turned off by the user) |

The components are still individually exported (all take no props) for
advanced setups that build their own desktop shell. The control panels
are also individually exported (`ClassicyAppearanceManager`,
`ClassicyDateAndTimeManager`, `ClassicyDriveSetup`, `ClassicySoundManager`,
`ClassicyScreenSaverManager`, `ClassicyControlStripManager`,
`ClassicyAppleMenuOptions`; the Date & Time panel has Mac OS 8.5's Help
button at its lower left, opening its Apple Guide topic, `date-and-time`),
and `PDFViewerDocument` (`{ url, data?, onLoadError? }` — data = gzip+base64url bytes;
`onLoadError(error)` is called once when the document cannot be loaded, after
"Couldn't load this PDF." shows) is a standalone PDF renderer with zoom/pan
usable inside any consumer window.

A document a bundled viewer cannot read (any document reaches Movie Player,
Picture Viewer, PDF Viewer and HyperCard through the Finder's Easy Open
dialog) closes its window, and the application says "The document “…” could
not be opened." in its own stop alert, in front (HyperCard keeps its own
sentence for a file that is not a valid stack); `useResolvedMediaSource(url,
data, mimeType, onError?)` reports `_data` it cannot decode to `onError`,
never as an unhandled rejection.

An Appearance Package may rename or re-icon any built-in app by its id
(`apps: { "MoviePlayer.app": { name: "Media Player" } }`, §8, "App display
overrides"). The ids, `*AppInfo` constants and action types below never
change with the package. The bundled apps dispatch literal file action types
(`ClassicyAppMoviePlayerCloseFile`, `ClassicyAppPictureViewerCloseFile`,
`ClassicyAppPDFViewerCloseFile`, `ClassicyAppSimpleTextOpenFile`/`CloseFile`),
never ones built from a name.

#### Driving the built-in apps by dispatch

Each media app exports an `*AppInfo` constant (`{ id, name, icon }` — ready
for `ClassicyAppOpen`) and open/close actions. One dispatch opens a document:

```ts
import { MoviePlayerAppInfo } from '@classicy/classicy'
dispatch({
    type: 'ClassicyAppMoviePlayerOpenDocument',
    document: { url: 'https://example.com/clip.mp4', name: 'Clip', type: 'video' },
})
```

| App (`*AppInfo` id) | Action | Payload |
|---|---|---|
| Movie Player (`MoviePlayer.app`) | `ClassicyAppMoviePlayerOpenDocument` / `OpenDocuments` / `CloseDocument` | `document` (or `documents[]`): FS path string OR `{ url*, name?, type? ("audio"\|"video"\|"image"), icon?, subtitlesUrl? }`; deduped/matched by `url` |
| | `ClassicyAppMoviePlayerOpenFile` / `CloseFile` | `{ path: string }` (ClassicyFileSystem path) |
| Picture Viewer (`PictureViewer.app`) | `ClassicyAppPictureViewerOpenDocument` / `OpenDocuments` / `CloseDocument` | `document`: path string OR `{ url*, name?, icon? }` |
| | `ClassicyAppPictureViewerOpenFile` / `CloseFile` | `{ path: string }` |
| PDF Viewer (`PDFViewer.app`) | `ClassicyAppPDFViewerOpenFile` / `CloseFile` | `{ path: string }` (FS path only) |
| Web Viewer (`WebViewer.app`) | `ClassicyAppWebViewerOpenUrl` / `CloseUrl` | `{ url*: string, title?: string }`; `url` is the window identity — re-opening focuses the existing window |

Opening a file that is already open brings its app forward with the app's
last-focused window; under a package's `layout.document.reopenActivates`
(§8; Windows 98) the file's own window comes forward instead, in the generic
`ClassicyApp${name}OpenFile` route and the Movie Player's, Picture Viewer's
and PDF Viewer's `OpenFile` cases (`focusClassicyReopenedWindow`, which an
app with its own reducer calls with its own window key).

Exported zod schemas / types / guards: `MoviePlayerOpenFileSchema`,
`MoviePlayerData`/`isMoviePlayerData`, `PictureViewerOpenFileSchema`,
`isPictureViewerData`, `PDFViewerData`/`isPDFViewerData`,
`WebViewerOpenUrlSchema`, `WebViewerData`/`isWebViewerData` (prefer
`parseAppData` for new code).
