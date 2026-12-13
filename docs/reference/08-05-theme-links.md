[Reference index](../AGENT-REFERENCE.md) · §8, "Theme links (share by link)"

### Theme links (share by link)

A theme travels as a link: the theme file above, in the page address's
fragment (`ClassicyThemeLink.ts`, story 0232-tj2).

```
https://host/page#classicy-theme=<base64url(deflate(theme file JSON))>
```

- **Format.** The payload is the file Save Theme… writes
  (`compactClassicyThemeFile`: the same envelope and theme, without the
  indentation), UTF-8, raw DEFLATE at level 9 (fflate's `deflateSync`, not
  `CompressionStream`, which Safari 16.2 lacks), then unpadded base64url, so
  it needs no escaping; a padded payload is read too, and so is a key whose
  `=` a messenger percent-encoded (`#classicy-theme%3D…`, escapes in the
  payload decoded too). A fragment is never
  sent to the server. Platinum's themes make payloads of about 3,000
  characters and System 7's about 4,200 (each structural knob family on
  the core floor lengthens every link); `CLASSICY_THEME_LINK_MAX_LENGTH`
  (8192) caps them both ways: a longer theme is refused a link ("Save it as
  a file instead."), and a longer fragment is refused unread. The codec
  (`ClassicyThemeLinkCodec.internal.ts`, which imports only fflate) loads on
  first use with `import()`, a lazy chunk in the ES build (fflate is its own
  lazy chunk, `fflate-[hash].js`, by `chunkFileNames` in `vite.config.ts`,
  shared with the PDF viewer's worker source), so neither reaches the entry.
- **Making one.** `createClassicyThemeLink(theme, href = location.href)`
  resolves to `{ ok: true, url, payload }` (the address with its fragment
  replaced) or `{ ok: false, error }`: the theme is read back first, as
  `downloadClassicyTheme` does, so a theme that could not be opened (its
  package not installed) gets no link. `classicyThemeLinkUrl(payload,
  href?)` builds the address for a payload. The Themes tab's **Copy Theme
  Link** copies the active theme's link to the clipboard (the Clipboard API,
  else the `copy` command on a temporary read-only text field whose
  contents are selected first, the standard technique, since Safari copies
  only a selection; focus goes back to the button), then says "The link to
  “<name>” is on the clipboard." in a status line
  (`classicyAppearanceManagerThemeLinkStatus`, `--layout-item-gap` above
  the checkboxes while it says something); a failure shows the tab's stop
  alert. The
  link is made ahead, whenever the active theme changes, so the click writes
  the clipboard while Safari still counts it as the user's gesture, and the
  address is read at the click. The button shows only while a mounted
  desktop has `themeLinks` on (a link to a page that ignores it would open
  nothing).
- **Reading one.** `readClassicyThemeLink(hash)` (`location.hash`, with or
  without `#`) resolves to `null` when the fragment is not a theme link
  (`classicyThemeLinkPayload(hash)` is `null`), else to what
  `parseClassicyThemeFile(text, "link")` gives for the decoded text: the
  schema, the installed-package check and the wallpaper rules of Load
  Theme…, with errors naming a link (`This theme link was made by a newer
  version of Classicy …`). Before that it refuses a payload over the cap
  ("This theme link is too long to open."), one that is not base64url, raw
  DEFLATE and UTF-8, JSON or a theme file ("This link is damaged: it does
  not hold a theme."), and one that inflates past
  `CLASSICY_THEME_FILE_MAX_LENGTH` (256 K; "This theme link holds more than
  a theme."). The payload cap bounds the inflate (about 6 KB of DEFLATE, at
  most about 6 MB).
- **Opening one: `ClassicyDesktop`'s `themeLinks`** (and `Classicy`'s),
  **off by default**, since the host decides whether its addresses import
  themes; the example app and Storybook's desktop decorator turn it on. On
  mount and on every `hashchange` the desktop reads the page's link
  (`ClassicyThemeLinkImport.internal.tsx`) and shows, in its dialog
  overlay, once no boot screen covers the desktop (below):
  1. a stop alert, "The theme in this link could not be added.", with the
     reason, for a link that cannot be opened (oversized, damaged, invalid
     settings, an uninstalled package). The reason is shown without control
     or format characters, like the name below, since it can quote the
     link's package id or setting names. While it shows, a change to the
     package registry reads the link again, so a package a host registers
     late (Storybook imports System 7 only once chosen) still opens it;
  2. else a caution alert, "Add the theme “<name>” from this link?", naming
     its appearance and whether adding it switches to another one, with
     **Cancel the default** (HIGOS8 p.63 makes a caution alert's go-ahead
     button the default; p.23 allows Cancel when going ahead is at all
     risky, and accepting untrusted input the user never asked for is). The
     buttons keep their places, Cancel left of Add Theme, with the ring on
     Cancel: HIGOS8 p.72 ("The default button is not necessarily the button
     in the lower-right corner … If this choice was 'Cancel', for example,
     the default button would be on the left side of the dialog box") and
     HIG7 p.196 (the action button lower right, Cancel to its left, so the
     buttons do not move with the default). The name is shown without
     control or format characters (`\p{Cc}`, `\p{Cf}`: bidi overrides,
     zero-width characters). Nothing is dispatched before **Add Theme**. A
     link the user cancels is not asked about again during that page load
     (the same payload arriving again is dropped quietly, and taken out of
     the address);
  3. for a theme whose `desktop.backgroundImage` is an http(s) URL
     (`classicyThemeLinkRemoteWallpaperHost`; a registered wallpaper reads
     back as its filename, so any URL left is remote), a second caution
     alert, "Use the desktop picture from <host>?" (the host in its ASCII
     form), with **Don’t Use the default**: until **Use Picture** the URL is
     neither shown nor stored, so a link never makes the browser fetch it
     unasked. Don’t Use (or Escape) imports the theme with no picture (`""`,
     its color);
  4. the import itself, as Load Theme… does it: a theme of another
     installed package dispatches `ClassicyDesktopChangeAppearancePackage`
     first, then `ClassicyDesktopImportTheme` adds it as a new custom theme
     (the reducer validates it again and names it apart, above) and makes it
     current.

  **No alert shows while a boot screen covers the desktop** (the pre-boot
  screen until power-on, the startup screen while it runs): one there would
  take the focus, and the keystrokes meant for the boot screen. The link is
  read and held meanwhile and stays in the address. The boot screens say
  they cover the desktop with `useClassicyBootScreenActive(covering)`
  (`Boot/ClassicyBootScreenActive.ts`; `useClassicyBooting()` reads it); a
  host's own `bootScreen` should call it too, with its own visibility, or
  the desktop cannot tell when it ends and asks at once. The Notification
  Manager waits on the same hold (§4.11), so a host boot screen that passes
  `true` and stays mounted after it is hidden holds both for the session.

  Once the alert closes, whatever the answer, the link is removed from the
  address (`history.replaceState` with `withoutClassicyThemeLink(href)`),
  so a reload does not ask again. A page with several desktops asks once
  (the first to see the link claims it); one unmounted mid-question leaves
  the link in the address and hands it on to another mounted desktop that
  opens links. A second link arriving while one is asked about waits for
  that answer, then is asked about (it is not the first's to remove). A
  read that fails unexpectedly is logged (`classicyLog` error,
  `ClassicyThemeLink`) and gives the claim back. A desktop without the prop
  leaves the fragment alone.

```ts
import {
    createClassicyThemeLink,      // (theme, href?) => Promise<{ ok: true, url, payload } | { ok: false, error }>
    readClassicyThemeLink,        // (hash) => Promise<null | { ok: true, theme } | { ok: false, error }>
    classicyThemeLinkPayload,     // (hash) => payload string | null
    classicyThemeLinkUrl,         // (payload, href?) => address with the theme link | undefined
    classicyThemeLinkRemoteWallpaperHost, // (theme) => host of a remote http(s) picture | undefined
    withoutClassicyThemeLink,     // (href) => href without its fragment
    CLASSICY_THEME_LINK_KEY,      // "classicy-theme"
    CLASSICY_THEME_LINK_MAX_LENGTH, // 8192
} from '@classicy/classicy'

<Classicy themeLinks>…</Classicy>
```
