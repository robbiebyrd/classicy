[Reference index](../AGENT-REFERENCE.md) · §4.9

### 4.9 QuickTime media primitives

`QuickTimeVideoEmbed` (required: `appId`, `name`, `url`, `type: "audio"|"video"`;
optional: `windowId` (the window whose focus enables the keyboard shortcuts;
default `${appId}_MoviePlayer_${url}`), `subtitlesUrl`, `autoPlay`,
`hideControls`, `controlsDocked`,
`muted`, `playing`/`onPlayingChange`, `volume`/`onVolumeChange`,
`captionsEnabled`/`onCaptionsEnabledChange`, `captionStyle`, `onMediaElement`,
`crossOrigin`, `playsInline`) plus the individual controls:
`QuickTimePlayPauseButton`, `QuickTimeFullscreenButton`, `QuickTimeSeekBar`,
`QuickTimeVolumeControl`, `QuickTimeCaptionsOverlay`, and hooks
`useQuickTimePlayback`, `useQuickTimeSubtitles`, `useControllableState`.

A `captionStyle`'s colors reach the cue as custom properties, not inline
`color`: `--classicy-caption-fg` and `--classicy-caption-bg` (`"r, g, b"`) and
`--classicy-caption-fg-alpha` / `--classicy-caption-bg-alpha`, composed by
`.quickTimePlayerCaptions.quickTimePlayerCaptionsCustomStyle` in
`QuickTimeCaptionsOverlay.scss`. The themed caption look (Platinum: theme
colors, a glow and a saturating filter) is the package's, on
`.quickTimePlayerCaptions:not(.quickTimePlayerCaptionsCustomStyle)`, so it
never touches a cue with a `captionStyle`; a package that themes captions
should skip that class the same way, or its layer beats the viewer's colors.

That rule sits in `classicy.base`, so the end user's caption colors no
longer carry inline precedence. Host CSS in `classicy.user`, or unlayered,
overrides them: `.quickTimePlayerCaptions { color: yellow }` there wins over
the viewer's chosen foreground. Caption colors are an accessibility
preference, so a host should not restyle `.quickTimePlayerCaptions` color or
background unless it means to override the viewer. To theme captions and
still honor a `captionStyle`, select
`.quickTimePlayerCaptions:not(.quickTimePlayerCaptionsCustomStyle)` (the
class is set only when a `captionStyle` is passed).

`QuickTimeVideoEmbed` also takes `options` (passed to `react-player` as its
`config`) and the media callbacks `onReady` (ready to play), `onWaiting`
(stalled, waiting for data) and `onPlaying` (playback started or resumed).
