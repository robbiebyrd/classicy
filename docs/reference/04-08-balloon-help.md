[Reference index](../AGENT-REFERENCE.md) · §4.8

### 4.8 Balloon help

```tsx
<ClassicyBalloonHelp content="Click to open" title="Open File" position="top-left" delay={600}>
    <ClassicyButton>Open</ClassicyButton>
</ClassicyBalloonHelp>
```

- Positions: `top-left | top-center | top-right | bottom-left | bottom-center | bottom-right` (default `top-left`); `delay` default the package's `layout.balloonHelp.delayMs`, else 600 ms.
- Rendered via portal into `#classicyDesktop`, so never clipped by overflow.
- The wrapper is `position: relative; display: inline-block`. If that breaks
  your layout, use the hook instead — zero added DOM:

```tsx
const { handlers, balloon } = useClassicyBalloonHelp(myRef, { content: 'Hi', position: 'top-right' })
return <div ref={myRef} {...handlers}>target{balloon}</div>
```

- Globally disabled via `dispatch({ type: 'ClassicyDesktopSetBalloonHelp', disableBalloonHelp: true })`.
- The hook's optional third argument, `{ force: true }`
  (`ClassicyBalloonHelpOptions`), shows the balloon even while balloon help
  is turned off: for a tooltip rather than a help balloon, which Windows
  shows whatever the toggle says (`ClassicyTaskbar`'s window buttons use it
  for a title cut short, WIG Ch.3 "Window Buttons", p.15). Omitted, or
  `force: false`, the toggle hides it as before; a `config` is still needed.
- Where it goes is the active package's `layout.balloonHelp.placement` (§8,
  "Layout declarations"). `anchor` (the default; Platinum, System 7): against
  the anchor, on the side `position` prefers, flipped where there is no room,
  its tail pointing at it. `pointer` (Windows 98's ToolTip; WIG Ch.7
  "Tooltip Controls", p.133): it opens once the pointer has rested on the
  anchor for the delay (a move restarts the wait), with its top-left corner at
  the pointer's hot spot and no tail: below the pointer, its container
  carrying `classicyBalloonHelpPointerBelow` (the package's stylesheet sets
  how far under the cursor: Windows 98 `margin-top: var(--tooltip-pointer-offset)`,
  20 px, Wine's TOOLTIPS_Show), moved left to end at the desktop's right edge
  (never past its left), and above the anchor where it would pass the
  desktop's bottom (`classicyBalloonHelpPointerAbove`, its bottom at the
  anchor's top; Windows 98 two pixels clear); a shown tip stays where it
  opened. A press on the anchor hides it, and cancels a pending one, until the
  pointer leaves. The pointer is followed by `mousemove` and `mousedown`
  listeners the hook adds to the anchor element itself, so `handlers` keeps
  its keys (`onMouseEnter`, `onMouseLeave`, `aria-describedby`) and never
  overrides the anchor's own handlers (a desktop icon's drag). The settling
  is `resolveBalloonPointerPlacement(point, box, bounds)`, exported beside
  `resolveBalloonPosition`.
- What's This? and F1, under the package's `layout.balloonHelp.contextHelp`
  `"whatsThis"` (§8; Windows 98; WIG Ch.12 "Context-Sensitive Help",
  pp.273-275; App. B Table B.2): the help a balloon shows is also the
  element's context-sensitive Help. Every anchor given a config is
  registered with it (`registerClassicyHelpAnchor`, a WeakMap, whatever the
  layout and whether balloons are shown; nothing changes on the page), and
  `BalloonHelp/ClassicyWhatsThis.internal.ts` (internal, not in the barrel)
  holds the mode: `startClassicyWhatsThis(scope?)` (a window's root, else
  the active window; again, it ends the mode), `stopClassicyWhatsThis()`,
  `useClassicyWhatsThisActive()` and `showClassicyContextHelp(anchor, at?)`.
  While the mode is on (session state, never persisted) the document
  element carries `classicyWhatsThisMode` and the active window shows the
  `help` cursor role (`--classicy-cursor-help`, else the browser's `help`
  keyword; `ClassicyBalloonHelp.scss`); a button-1 or button-2 press in the
  scope is swallowed with the rest of that press: on an element with help
  (itself or its nearest described ancestor) it shows that help as a
  pop-up at the press and ends the mode, on anything else it keeps the
  mode. A press on a menu title or item, or button 2 on a
  `ClassicyContextualMenuTarget`, passes through and keeps the mode until
  the menu closes; a control carrying `data-classicy-whats-this` (the
  command's own "?" box) passes through too; Escape (taken from everything
  else, a dialog's Cancel included), a press outside the scope (which goes
  on to what it pressed), the window losing focus or the command again ends
  it. The pop-up (`ClassicyWhatsThisPopup`, mounted by
  `ClassicyContextualMenuProvider`) is `classicyBalloonHelpContainer` >
  `classicyBalloonHelp classicyBalloonHelpContext` (`role="tooltip"`, the
  title and text as a balloon's) in `#classicyDesktop`, centered across the
  press with its top there, or below an element (F1, a call with no point),
  kept on the desktop (`resolveClassicyContextHelpPlacement`, WinHelp's
  placement as Wine's winhlp32 has it); the next press or key (not a bare
  modifier), which it takes, or the window losing focus closes it. F1 (no
  modifier) shows the focused element's help below it, or, with none,
  dispatches `APPLE_GUIDE_SHOW_HELP_TOPICS_EVENT`; Shift+F1 starts or ends
  the mode on the active window (`useClassicyContextHelpKeys`, mounted by
  the provider; keys outside the desktop are left alone, both taken with
  `preventDefault`). A right-click on a described control in a window that
  opens no menu of its own shows a menu holding "What's This?" alone
  (access key W, user.exe's "&What's This?"), which shows the help at the
  click. Without the key none of this runs: F1 and Shift+F1 stay the
  browser's, and the functions do nothing.
- `useClassicyBalloonHelp(ref, config, options?)`: `options.force` shows
  the balloon even while balloon help is turned off (`disableBalloonHelp`),
  for a tip that is a tooltip (the shell's step 4 contract,
  `ClassicyBalloonHelpOptions`); omitted, the toggle hides it as before.
- ToolTip timing and gating, each under its key of the package's
  `layout.balloonHelp` (§8; Windows 98; WIG Ch.12 "Tooltips", p.276;
  Wine's `tooltips.c`), every key absent keeping the behavior above
  (Platinum, System 7): `delayMs` is the wait where the config names no
  `delay` (Windows 98 500, the double-click time); `reshowMs` (100): a tip
  whose pointer arrives within that long of leaving another *shown* tip's
  element, page-wide (a module stamp), waits only that long, for its whole
  visit (TTDT_RESHOW, "moved from one to another"; the WIG's "display the
  new tooltip immediately"); `autoPopMs` (5000): a shown tip hides after
  that long without a pointer move over its element (each move restarts
  it), and stays hidden until the pointer leaves; `hideOnPress`: a press
  (`pointerdown` or `mousedown`) on the element hides the tip, or cancels
  its wait, until the pointer leaves, at the anchor too (at the pointer it
  always did); `activeWindowOnly`: an element in an inactive window
  (its `.classicyWindow` root without the `active` state, read from the
  document when the tip would show and watched while it shows, so the hook
  imports nothing of the window's) shows no tip, a shown one hides
  when its window goes inactive, and the next move or arrival starts again
  once it is active; an element outside any window (desktop icons, the
  taskbar) is unaffected. The What's This? pop-up is not a tip and follows
  none of these.
- `unlabeledTips` (Windows 98; WIG Ch.12 "Tooltips", p.276, Figure 12.6;
  App. C "User Assistance", p.364): a `ClassicyBevelButton` with no text
  children and an accessible name (`aria-label`, else `iconAlt`) shows that
  name as its tip, forced (`force`), through a small internal component
  mounted only while there is one (`ClassicyBevelButtonTip`), so a button
  without adds no hook and no DOM; the tip's id joins the button's
  `aria-describedby` while it shows. A toolbar's icon-only buttons
  (`ClassicyButtonToolbar`) are named this way.
- The rich text editor's toolbar tips (MDXEditor's Radix tooltips): under
  every package (the audit's 12.10; a defect everywhere), they open in a
  `classicyRichTextEditorPopups` element the editor appends to its root's
  `.classicyDesktop` (`document.body` outside one), MDXEditor's
  `overlayContainer` from the first render, so the package draws
  `.classicyRichTextEditorPopups [data-radix-popper-content-wrapper] > *`:
  Platinum's and System 7's help balloon box (white, a one-pixel black
  line, the balloon's round corners, padding, widths and text; no tail),
  Windows 98's ToolTip. The base sheet gives it only the balloons' z-index
  (100000), so it shows above the windows.
