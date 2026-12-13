[Reference index](../AGENT-REFERENCE.md) · §4.11

### 4.11 Notifications (the Notification Manager)

An app or a host asks for the user's attention, from anywhere (outside React
included), the way the Mac OS Notification Manager let a background
application do (Inside Macintosh: Processes, ch. 5, pp. 5-3 to 5-11):

```ts
import { classicyNotify, removeClassicyNotification } from '@classicy/classicy'

const id = classicyNotify({
    appId: 'Mail.app',                      // required: the app asking
    message: 'You have 3 new messages.',    // optional: a note alert with OK
    sound: true,                            // optional: the user's alert sound
    onResponse: (id) => {},                 // optional: after OK
})
removeClassicyNotification(id)              // NMRemove
```

| Field | Default | What it does (the `NMRec` field) |
|---|---|---|
| `appId` * | — | the app asking; a missing or empty one posts nothing (`""` returned, one `classicyLog` error) |
| `mark?` | `true` | a ◆ beside the app in the Application menu (`nmMark`), while the app is listed there and in the background: the front app keeps its ✓ ("the diamond is replaced by a checkmark", p. 5-4) |
| `icon?` | the app's icon, as the Application menu shows it | the small icon that blinks in the menu bar (`nmIcon`); `false` for none |
| `sound?` | none | `true`, the user's alert sound; a string, a sprite of the loaded sound packs (`nmSound`). Played once through the sound manager at the alert volume (system volume × `Appearance.alertVolume`), silent while muted (`classicyAlertVolumeSoundAction`) |
| `message?` | none | a non-empty string shows a note alert with that text and an OK button (`nmStr`, Figure 5-2), once |
| `onResponse?` | — | called once with the id, last (`nmResp`): after the alert's OK, or, with no alert, once the request is presented; never for a request removed first. An exception it throws is logged, not rethrown |
| `removeOnActivate?` | `true` | remove the request when its app comes to the front (below) |

What the user sees, in the reference's order (p. 5-4): the mark, the
blinking icon, the sound, then the alert.

- **The icon** blinks over the Application menu's title when the request
  marks an app that menu lists, else over the Apple menu's (p. 5-4; a
  request from an app that is not open, or with `mark: false`, blinks over
  the Apple menu). Each title shows its requests' icons in turn, then its
  own, each for `CLASSICY_NOTIFICATION_BLINK_MS` (exported; 1000 ms,
  measured on Mac OS 8.1 under Infinite Mac, 1002 ms on average over 11
  frames, and the System 7.1 Notification Manager's 60-tick wait; Inside
  Macintosh says only "periodically"), so one request's icon alternates
  with the title's own; with icons over both titles the two alternate half
  a period apart. The timer runs only while a title blinks where it is
  drawn: once a second, twice while both titles blink, never under window
  placement. For users who prefer reduced motion
  (`prefers-reduced-motion: reduce`) nothing blinks: each title shows its
  first request's icon steadily. While a menu of the bar is open the blink
  stops on the frame it showed, and the open title itself shows its own
  icon, as Mac OS 8.1 draws them (observed on Infinite Mac: with the
  Finder's File menu open the Application title kept whichever icon it
  showed; with the Application menu open its title showed the front
  application's icon, at every phase tried; the title crops, twelve
  frames each, are `packages/appearance/platinum/resources/screenshots/mac-os-8.1/platinum-81-blink-filemenu-open-sheet.png`
  and `platinum-81-blink-appmenu-open-sheet.png`, the open menu
  `platinum-81-appmenu-notification-open.png`). The Apple title's case is
  inferred from the Application title's, not observed: it is the same
  Menu Manager tracking and the same `NMTask` that does not run during it,
  but a stock 8.1 has nothing that posts an unmarked request (every
  request there comes from an application, marked, so it blinks over the
  Application menu), so no icon blinks over the Apple menu to watch. On a
  request's frame the Application menu's title is that request's icon
  alone, centered in the title, as Mac OS 8.5 draws it (observed on
  Infinite Mac, the 8.5 audit's F1: Script Editor's 1-bit icon at x
  584-599 of the Finder's 555-628 title, the name gone, the grip, the
  title's width and the clock unmoved;
  `resources/screenshots/mac-os-8.5/platinum-85-appmenu-blink-name.png` and
  `-blink-request.png`): the title carries
  `classicyDesktopMenuAppSwitcherRequest`, and the base sheet hides the name
  (`visibility: hidden`, so its width is kept) and moves the icon to the
  middle of the title's contents on a whole pixel (`round(up, 50%)` less
  half the icon, which is 8.5's Menu Manager place, the title's left plus
  half its width less the icon's, rounded down, while the end padding is the
  start's plus one, as Platinum's are; with equal paddings only for an even
  content width). The other frame is the front application's icon and
  name. A title showing its icon alone (the grip's setting, or System 7's)
  swaps the icon in place, as Mac OS 8.1's icon-only title does. While a title carries requests it
  carries an `aria-description` naming their apps ("Mail requests your
  attention", "Mail and Chat request your attention";
  `classicyNotificationMenuBarDescriptions`).
- **The alert** is a `ClassicyAlert` (note icon, the message as its label,
  OK), one request at a time, oldest first; the others wait their turn. It
  opens over the front application (`useFrontAppId()`; an extension's
  floating window, Apple Guide's, never hosts it), as a window of that app,
  so it makes no other app active. The one exception is a dialog an
  extension put up over the front app while it holds the focus: the alert
  is then that extension's window, over the dialog, so answering it hands
  the focus back to the dialog (`ClassicyWindowDestroy` focuses the
  extension's open modal first) rather than to the front app under it. It
  plays no sound of its own (`playSound={false}`):
  the request's `sound` is its only sound. It stays that app's window only
  while the app is open and shown: should it quit or be hidden, the alert
  moves to the app in front (else the Finder, else the first shown
  application), and with no app shown it waits, drawing nothing. Its
  window id carries a per-page token, and no modal window's record is
  persisted, so an alert open at a reload leaves nothing behind. A `sound`
  naming a sprite no registered pack has plays nothing and is logged once
  (`ClassicyNotification`).
- **Requests stay** until they are removed, as the reference's do: the mark
  and the icon remain; the sound and the alert are presented once (p. 5-5).
  A request is removed by `removeClassicyNotification(id)` (which also
  dismisses its alert, unanswered, if it is showing or waiting); when its
  app comes to the front (it becomes the front application, `frontAppIdOf`;
  the raw `focusedAppId` is not read, so a click from Apple Guide's floating
  window back to the app in front, or an extension's dialog handing the
  focus back, brings nothing forward), unless
  `removeOnActivate` is `false`, which is what Inside Macintosh asks an
  application to do ("you can do this in the response procedure or when
  your application returns to the foreground", p. 5-6): the Notification
  Manager itself never removed a request; and when its app quits (an open
  app closing), as the Notification Manager flushed a quitting
  application's requests. A request posted by the front app for itself
  stays until the app comes forward again, or until the user answers its
  alert (below). With no app in front the alert opens as a window of the
  Finder or of the first shown application, which may be the notifying
  app, and opening it focuses that app; that focus is the alert's, not the
  user's (Mac OS's alert never changed the front process), so it removes
  nothing. When the user answers an alert its own app hosts (the front
  app's own request, or that fallback), they have attended to that app:
  the request is removed after `onResponse`, unless `removeOnActivate` is
  `false`; the app's other requests stay until it comes forward again. A
  request for an app that is not open stays until it opens (which brings
  it forward).
- **Presentation needs a desktop.** `ClassicyDesktop` mounts the controller
  that plays the sound, shows the alert, calls `onResponse` and removes
  requests; a request posted before it mounts is presented once it does,
  and each request's sound and alert are presented once, across remounts.
  While a boot screen covers the desktop, presentation waits (sound, alert
  and response), as the system notified the user "after the startup
  process completes" (p. 5-10): Classicy's own startup screen and the
  power-on overlay before it, and a host's own `bootScreen` that calls
  `useClassicyBootScreenActive(visible)`. It is the same hold a theme
  link's alerts wait on (§8 "Theme links"; `Boot/ClassicyBootScreenActive.ts`,
  read with `useClassicyBooting()`); a host boot screen that does not call
  it holds nothing. The hold lasts as long as a caller passes `true` and
  stays mounted, so pass the screen's real visibility: a host boot screen
  kept mounted and hidden by CSS while it still passes `true` silences
  every notification for the session (no sound, no alert, no
  `onResponse`) and holds every theme link's alert.
  Under a package whose `layout.menuBar.placement` is `"window"` there is no
  Apple or Application menu, so the mark and the icon are not drawn; the
  sound and the alert still are.
- **Session state.** Requests live in a module store, never persisted.

Reading: `useClassicyNotifications()` (the installed requests, oldest first;
`useSyncExternalStore`), `listClassicyNotifications()`,
`getClassicyNotification(id)`, `subscribeClassicyNotifications(listener)`,
`useClassicyNotifiedAppIds()` / `getClassicyNotifiedAppIds()` (the apps a
request marks). Each `ClassicyNotification` is `{ id, appId, message?, mark,
icon?, sound?, removeOnActivate, onResponse? }`, frozen. For a list of apps
of your own (a palette of the same apps), pass the marked set to
`appSwitcherAppsFrom(apps, overrides, { notifiedAppIds, frontAppId })`:
each entry gets `notified: true`, and `appSwitcherEntryMark(entry, front)`
gives the menu item's `{ checked, mark? }`. Pass `frontAppId:
useFrontAppId()` too, as the menu bar does, so the front application alone
is `focused` (an extension's floating window never takes the ✓) and a front
extension's entry carries `extension: true`. `classicyNotificationMenuBarIcons(requests,
listed, iconFor)` sorts the icons onto the two titles.

The ◆ is `ClassicyMenuItem.mark: "diamond"`: the item's mark column carries
`classicyMenuItemDiamond` beside `classicyMenuItemCheck`, unless the item is
checked, and the package draws it (Platinum: Charcoal 12's 7 × 7 diamond
from Mac OS 8.1, pixel art on the title's baseline, as its check is;
System 7: Chicago 12's 7 × 7 diamond from Figure 5-1's bitmap as pixel
art, its top on the check's). The glyph sits in the
`aria-hidden` mark column, so the item carries `aria-description="Requests
your attention"`.

**HyperCard stacks may not post notifications** (story 0225-ci7's ruling):
there is no scriptable action for it. HyperTalk had no Notification Manager
command of its own that we found, and a request can play a sound and put up
a modal alert, which an untrusted stack should not be able to repeat at the
user. A host that wants it builds it on its own scriptable manifest action.
