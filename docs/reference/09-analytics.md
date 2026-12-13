[Reference index](../AGENT-REFERENCE.md) · §9

## 9. Analytics

```ts
import { useClassicyAnalytics, classicyWindowPagePath } from '@classicy/classicy'

const { track, page } = useClassicyAnalytics()  // referentially stable; silent no-ops without GA config
track('button_pressed', { which: 'ok' })         // event name gets the "classicy_" prefix
page('/myapp/settings', 'Settings')              // pageview paths are NOT prefixed
```

Configure via `ClassicyAppManagerProvider` (`gaMeasurementIds`,
`gtmContainerId`, `appName`, `eventPrefix`).

`ClassicyWindow` emits a pageview when it opens and again on each focus of an
already-open window. The path is derived as `/<app>/<window>`; window ids
containing `:` or `/` are treated as user data and collapse to `/file` or
`/folder`. That collapse is *syntactic* — **if your window id embeds user or
consumer data without a separator (e.g. a bare relative URL), pass
`analyticsPath` explicitly**, building it with
`classicyWindowPagePath(appId, "<safe-token>")` so the app segment stays in
sync. Use `analyticsExclude` to suppress a window's pageviews entirely. Window
*titles* go to GA verbatim (deliberate, for readable content reports). The
pageview title's app segment is the app record's internal name, but its window
segment is the window's title, so a window titled with an Appearance Package's
display name for its app (the control panels, HyperCard) sends that name
(§8, "App display overrides"). The About box's and desktop icons' `track`
payloads keep the app's own name and icon; a window's `track` payload carries
its `icon` prop, which for the control panels' windows is the display icon.

A menu item that stands for user data sets `analyticsPrivate: true`
(`ClassicyMenuItem`): its `hover` and `selected` events then carry only its
`id`, `disabled`, `event` and `childrenCount`, so give it an id free of that
data too. The Apple menu's Recent Applications and Recent Documents items do
(§11, "Recent Items").
