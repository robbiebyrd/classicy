[Reference index](../AGENT-REFERENCE.md) · §12

## 12. Date & Time (Virtual Clock)

The desktop runs a virtual clock (pausable, offsettable, boundable —
persisted in `System.Manager.DateAndTime`). Read and control it with:

```ts
import { useClassicyDateTime } from '@classicy/classicy'

const { localDate, localHMS, tzOffset, paused, boundaryLocked,
        setDateTime, setTzOffset, pause, resume } = useClassicyDateTime({ tick: true })
```

`tick: true` (default `false`) makes `localDate` (TZ-adjusted `Date`) and
`localHMS` (`"HH:MM:SS"`) advance every second, drift-free. It stops at
`maxDateTime` (`boundaryLocked`), and so does the menu bar's clock, which
stores the bound as it reaches it and never shows a second past it. Actions (all
routed via the `ClassicyManagerDateTime*` prefix):

| Type | Payload | Effect |
|---|---|---|
| `ClassicyManagerDateTimeSet` | `{ dateTime: Date }` (a real `Date` instance) | set the clock; clamped into `[minDateTime, maxDateTime]`, the bounds compared as instants (`Date.parse`), so a bound written `"…T12:00:00Z"` or with an offset (`"…T17:00:00+05:00"`) locks the clock as `"…T12:00:00.000Z"` does; the bound reached is stored in `toISOString()`'s form |
| `ClassicyManagerDateTimeTZSet` | `{ tzOffset: string }` (numeric, −12…14) | set timezone offset; the zone is no city's (`timeZoneCity` null) |
| `ClassicyManagerDateTimeSync` | — | adopt host machine time + offset (honors bounds); with a city chosen, the time only, the city's zone kept (its daylight-saving time read at the new time), as 8.5's network time sets it, and under `syncTimeOnly` the calendar date shown (read in the city's zone) kept too, the city never forgotten; without a city, `daylightSavingInEffect` set to whether the browser's zone is in daylight-saving time, so the offset adopted and the flag agree; records `networkTime.lastSync` |
| `ClassicyManagerDateTimeSetCity` | `{ city: string }` ("City, Country", one of `CLASSICY_TIME_ZONE_CITIES`) | Set Time Zone's OK: the city and its zone (an unknown city is refused with a warning) |
| `ClassicyManagerDateTimeSetDaylightSaving` | `{ automatic?: boolean, inEffect?: boolean }` | "Set Daylight-Saving Time Automatically" (default on: a city's zone rules set `timeZoneOffset` and `daylightSavingInEffect` as the clock runs) and, while it is off, "Daylight-Saving Time is in effect" (the city's standard offset plus its shift; a clock with no city moves an hour) |
| `ClassicyManagerDateTimeSetNetworkTime` | `{ enabled?, server?, update?: "automatic" \| "every" \| "manual", everyHours?: 1…999 }` | "Use a Network Time Server" and Server Options; while enabled, Date & Time syncs as Mac OS 8.5's: when the clock reads a second off the computer's ("automatically"), every N hours after the last sync, or only on Set Time Now (`useClassicyNetworkTime`, checked on mount and each minute; never while `dateTimeLocked`, paused or at a bound) |
| `ClassicyManagerDateTimeSetDateFormat` | `{ dateFormat: Partial<ClassicyDateFormat> }` | Date Formats' OK: the short date's order, separator, leading zeros and century, the long date's prefix, parts, separators and leading zero; each field checked, a bad one kept as it was |
| `ClassicyManagerDateTimeSetTimeFormat` | `{ timeFormat?: Partial<ClassicyTimeFormat>, militaryTime?: boolean }` | Time Formats' OK: 24 hour (`militaryTime`), noon and midnight at 0:00 or 12:00, the leading zero for the hour, the before/after-noon strings and the separator |
| `ClassicyManagerDateTimeSetClockOptions` | `{ displaySeconds?, displayPeriod?, displayDay?, flashSeparators? }` | Clock Options' OK: the menu bar clock's display format (8.5's defaults: no seconds, AM/PM, no day, no flashing) |
| `ClassicyManagerDateTimeShowClock` | `{ show: boolean }` | the panel's Menu Bar Clock On / Off |
| `ClassicyManagerDateTimePause` / `Resume` | — | freeze/unfreeze (`Resume` is a no-op while `boundaryLocked`) |
| `ClassicyManagerDateTimeLock` / `Unlock` | — | lock the control panel UI (`dateTimeLocked`, persisted; not a write guard: `Set` still applies), the same under either clock persistence |

**Clock persistence** (story 0237-k6w, the owner's ruling of 2026-12-03).
The provider's `clockPersistence` prop (`ClassicyClockPersistence`,
`ClassicyClockPersistence.ts`; also on `Classicy`) chooses how
`sanitizeStateForPersistence` saves the clock. It is a developer's option,
not a user setting, and is never saved. It is the provider's because saving
is the store's concern, which the provider configures (`defaultState`, the
file system), and a host with file dialogs and no desktop dates its files on
the same running clock.

- `"offset"` (the default): a running clock is saved as
  `DateAndTime.clockOffsetMs`, its lead over the host's clock in ms, with no
  `dateTime`, so it keeps running while the page is closed: a reload N
  minutes later shows the time N minutes on. The offset comes from the
  store's running clock (`ClassicyRunningClock.internal.ts`), which keeps
  its anchor at the menu bar clock's minute tick (`isClassicyClockTick`), so
  the tick, still written to the live store each minute for every reader of
  `dateTime`, changes no saved byte. Setting a time or a time zone, a Sync,
  Pause and Resume behave as before; a stopped clock (paused, or held at
  `maxDateTime`) is saved as `dateTime`, the moment it stopped at, and a
  Resume runs on from there.
- `"absolute"`: `dateTime` is saved as the store holds it, written at each
  minute, as every earlier build did, so a reload resumes from the saved
  moment.

A save holds one of the two fields, so the load reads it the same under
either mode: `migrateClassicyState`'s clock step (`migrateClockOffset`,
shape-detecting and idempotent, no version number) turns a
`clockOffsetMs` into `dateTime`, the host's time now plus it, kept within
`[minDateTime, maxDateTime]` (`boundaryLocked` at the upper bound), and
drops it; the live store never holds `clockOffsetMs`. The step notes that
read with its real time (`noteClassicyClockReading`,
`ClassicyClockTick.internal.ts`), and the store's running clock anchors
that `dateTime` there (`classicyClockAnchorRealMs`), not when it first sees
it, so a save and reload keeps the offset to the millisecond. The menu bar
clock and `useClassicyDateTime` (with `tick`) anchor on the store's running
clock, read when they mount (their first render paints it) or the store's
time changes
(`readClassicyStoreRunningClock`, `ClassicyRunningClock.internal.ts`): it
has counted every Pause and Resume since the stored time was written, which
Pause and Resume do not rewrite, so a clock mounted after a startup screen,
or after a Pause and Resume (the Date & Time panel opening, a host with no
desktop and so no tick), shows the time now, as the file dates do. A `dateTime` saved
alone, by a build before the option or under `"absolute"`, loads as it is:
**an old save's first load under `"offset"` shows the moment it was saved
at**, as it did before, and from the next save on the clock keeps running
across reloads. A save made under `"offset"` and loaded under `"absolute"`
shows the time the offset reaches now.

**Projects that run on real time must set it.** A project whose clock is a
playback position, such as 911realtime.org
([github.com/keeping-history/rt911](https://github.com/keeping-history/rt911)),
which replays September 11, 2001 in real time and locks the clock to its
broadcast's time (`ClassicyManagerDateTimeLock` while an operator forces
it), sets `clockPersistence="absolute"` in its own project: a returning
visitor resumes the day where they left it, and the stream seeks to that
moment, rather than skipping everything that aired while the page was
closed. The default changed with this option, so such a project must set it
explicitly.

Pure helpers: `toLocalDate(iso, tzOffsetHours)`, `toLocalHMS(iso, tzOffsetHours)`,
`classicyClockOffsetHours(timeZoneOffset)` (the stored offset in hours
east of UTC, fractional zones included: a Sync stores 5.5 in India, 5.75 in
Nepal, -3.5 in Newfoundland; 0 for a value that is not a number; the one
reading of the zone, which the menu bar's clock, the Date & Time control
panel, `useClassicyDateTime`'s `tzOffset` and every date the Finder and
Find File show go through) and `classicyClockDay(iso, tzOffsetHours)`
(`YYYY-MM-DD` on the clock, for a selector that changes only at its
midnight). The control panel shows the clock as it runs (the store's
running clock, `classicyFileSystemNow`), reading the current second when
its window opens and ticking each second while it is open, as Mac OS 8.1's
does; a Sync, a time set or a zone chosen in it shows at once. While a
field of its pickers holds the keyboard the fields stop, as 8.1's do, so
an edit sets the hour, minutes and seconds the user sees, and leaving the
fields lets them run on. An edit keeps every field it does not change as
the panel shows it: a date edit the time shown, a time edit the date
shown, and edits made in one visit each other's, each picker given the
other's edits (never re-seeded itself while it is edited) and bounded on
the whole date and time shown; nothing is read from the store's last
write, which the menu bar's clock makes once a minute and nothing makes
without it. It shows the clock's own wall time, given to its
pickers in their `utc` mode as a Date whose UTC fields are the clock's
(`toLocalDate`), a frame with no zone: the browser's daylight-saving
changes never apply, so a summer date read on a winter day reads its own
hour, and a clock time inside the browser zone's own spring-forward hour
or repeated autumn hour reads as it is. It reads the pickers' UTC fields
back as that wall time and takes it to the instant in milliseconds, so a fractional zone keeps its minutes and setting
the time never moves the clock's date; it stores what it always stored,
`dateTime` (a UTC instant) and the zone string.

**The panel as Mac OS 8.5 draws it** (finder round 3; the 8.5 audit's
captures, `resources/screenshots/mac-os-8.5/date-time/`): Current Date and
Current Time boxes side by side, each with its field and Date Formats… or
Time Formats…; the Time Zone box ("Set Daylight-Saving Time
Automatically", "Daylight-Saving Time is in effect", dimmed while
automatic, "<City> is a city in the current time zone." or "The time zone
has not been specified.", Set Time Zone…); the Use a Network Time Server
box (its checkbox the title; "Time server: …", the last sync, Server
Options…, dimmed until it is checked); the Menu Bar Clock heading with On /
Off (`show`) and Clock Options…; the Help button (Apple Guide's
`date-and-time` topic). There are no Time Format radios, Sync or Quit
button. Each button opens 8.5's movable modal dialog
(`ClassicyDateAndTimeDialogs.internal.tsx`), titled, OK the default and
Cancel on Escape: **Date Formats** (Region U.S., Long Date, Short Date,
Samples) and **Time Formats** (Region, Clock 24 or 12 hour with noon and
midnight, Format, leading zero, Samples) store `dateFormat` and
`timeFormat` (`ClassicyDateTimeFormats.ts`: the U.S. defaults, `classicyDateFormatOf`,
`classicyTimeFormatOf`, `formatClassicyShortDate`, `formatClassicyLongDate`,
`formatClassicyTime`), which the pickers (`order`, `separator`, leading
zeros, `showCentury`, `hourCycle`, `leadingZeroHour`, `periodLabels`) and
the menu bar's clock (its hour, separator and strings, and the short date
a click shows) read; **Set Time Zone** lists the cities
(`CLASSICY_TIME_ZONE_CITIES`, `ClassicyTimeZones.ts`: Mac OS 8.5's and
8.1's captured cities, TN1142's Regina and Tianjin, and a city for each
zone the old pop-up offered, fractional ones included) in City and Country
columns, sortable, sorted by City; a city's rules are its IANA zone's,
read through `Intl` (`classicyZoneOffsetHours`, `classicyCityClockOffset`,
and `classicyCityInstantForWall`, which the panel uses so a date set
across a daylight-saving change keeps the time typed, as Mac OS keeps
local time); **Server Options** (the server, the update rule, Set Time
Now, which is `ClassicyManagerDateTimeSync`); **Clock Options** (Menu Bar
Display Format's four options; the battery level, a custom clock color,
the chimes and the clock's font drawn as 8.5 draws them and dimmed:
Classicy has no battery, chime sounds or clock font of its own).

**Dates on the clock.** Every date the Finder, a `ClassicyFileBrowser` and
Find File show is on Classicy's clock, never in the browser's zone: the
list view's Date Modified and Date Created, its "Today" and "Yesterday"
(the clock's days), and Items Found's Last Modified, all in the zone the
clock reads (`classicyClockOffsetHours`), so a file saved at the clock's
8:30 reads 8:30 everywhere. A date is moved into the clock's frame with
`classicyClockDate(date, offsetHours)` (from `FinderViewOptions.ts`; its UTC
fields read the clock's wall time, `toLocalDate`'s frame) and written with
`formatFinderClockDate(value, now, relative)`, which reads UTC fields;
`formatFinderDate` still reads the browser's zone for hosts that call it.
The list view's `now` is in that frame (Finder passes `toLocalDate` of the
clock); omitted, it is the clock's day. The dates themselves come from the
clock too: a file created (`writeFile`, a file dialog's save) or saved
(SimpleText) while a user-set clock runs is dated on it, Date Created and
Date Modified alike (`ClassicyFileSystemClock.internal.ts`, which the store
points at its running clock as it loads: the stored `dateTime` plus the
real time since it was written, frozen while paused or held at a bound,
`ClassicyRunningClock.internal.ts`, so a host with file dialogs and no
desktop, where no menu bar clock writes the minute, dates files on it too).
