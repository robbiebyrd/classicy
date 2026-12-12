# Windows 98 evidence

One row per value the Windows 98 Appearance Package draws: what the value is,
Windows' own name for it, where it came from, and the theme value or
stylesheet constant that holds it. A scheme is one of the thirty-three color
schemes of Windows 98 SE's Display control panel (or the Windows 95 theme),
each a theme of `windows98.json`; "Windows Standard" is the default,
`windows98`, and "all" means every scheme.

| Status | Meaning | Rows |
| --- | --- | ---: |
| Read | taken from Windows 98 SE's own files: `SHELL2.INF`'s schemes, a resource in a CD binary, a CD bitmap, WAV or INF | 28 |
| Documented | from Microsoft's _Windows Interface Guidelines_ (1995) | 15 |
| Implementation | a metric or behavior taken from Wine's or ReactOS's source, which reproduce Windows' drawing | 19 |
| Adapted | a deliberate departure for the web | 2 |

No value here is measured from a real Windows screen yet: no capture of
Windows 95 or 98 exists in the repository (the audit, below, says so).
Screenshots belong in `resources/screenshots/windows95/` and
`resources/screenshots/windows98/` once a capture setup exists, and a
Measured status with them.

## Sources

- **Windows 98 SE's files:** the CD's cabinets and the system's binaries
  (`SHELL2.INF` in `PRECOPY2.CAB` for the schemes; `explorer.exe`,
  `shell32.dll`, `user.exe`, `shell.inf`, `MMOPT.INF`, the WAVs of
  `C:\WINDOWS\MEDIA`), each file's origin listed in
  [docs/windows98-asset-inventory.md](../../../docs/windows98-asset-inventory.md)
  ("inventory" below).
- **WIG:** _The Windows Interface Guidelines for Software Design_ (1995),
  [`resources/Microsoft_WindowsInterfaceGuidelines_1995.pdf`](resources/Microsoft_WindowsInterfaceGuidelines_1995.pdf),
  cited by chapter, topic and printed page, and audited in
  [docs/plans/windows-guidelines-audit.md](../../../docs/plans/windows-guidelines-audit.md)
  ("audit").
- **Wine and ReactOS:** their `user32`, `comctl32`, `shell32` and `explorer`
  sources, named by function (`draw_nc_frame`, `calc_menu_bar_size`,
  `TAB_EraseTabInterior`, `MENU_TAB_SPACE`, …).
- **R95 Fonts** (React95; Microsoft's 1987 bitmaps, MIT tooling) and
  **98.css** (MIT): only for the font; 98.css is also noted where a value's pixels are
  recorded only as matching its drawing.
- "README.md" is this package's [README](README.md), "AGENT-REFERENCE.md"
  [docs/AGENT-REFERENCE.md](../../../docs/AGENT-REFERENCE.md); a bare
  `_X.scss` is `src/styles/components/_X.scss`, except `_bevels.scss`, which
  is `src/styles/_bevels.scss`.

## Checked values

The Pinned column is checked by `src/Windows98Evidence.test.ts` on every test
run (`src/__tests__/evidenceTable.ts` at the repository root):
`<scheme>:<path>=<value>` must equal `windows98.json`'s theme at that path
(colors compared as hex), the scheme `*` meaning every scheme, the value
holding in each;
`layout:<path>=<value>` the package's `layout`; `scss:<file>:<text>` and
`src:<file>:<text>` text in that file (a Sass variable or custom property it
defines must be used there); `file:<file>` a file the package ships under
`src/`. A row whose value moves fails the test until this file moves with it.

## Color schemes

| Element | Scheme | Windows name | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- | --- |
| The scheme set | all | `HKCU\Control Panel\Appearance\Schemes` | the thirty-three schemes of Windows 98 SE's Display control panel, each decoded from the 520-byte blob `SHELL2.INF`'s `[schemes.reg]` writes (a NONCLIENTMETRICS, the icon font and 29 COLORREFs) and named as Windows names it; Windows Standard (`windows98`) the defaults | Read | `windows98:name=Windows Standard`<br>`windows98Brick:name=Brick`<br>`windows98HighContrastBlackExtraLarge:name=High Contrast Black (extra large)`<br>`windows98RoseLarge:name=Rose (large)` | `SHELL2.INF` (`PRECOPY2.CAB`), `[schemes.reg]`: README.md:819-829; src/index.ts:7-16; written out independently in src/ClassicyWindows98.test.ts:277-288 |
| 3-D object colors | Windows Standard | COLOR_3DHILIGHT, COLOR_3DLIGHT, COLOR_3DFACE, COLOR_3DSHADOW, COLOR_3DDKSHADOW | `#FFFFFF`, `#DFDFDF`, `#C0C0C0`, `#808080`, `#000000`: palette slots 1, 2, 3, 5 and 7 | Read | `windows98:color.system.0=#FFFFFF`<br>`windows98:color.system.1=#DFDFDF`<br>`windows98:color.system.2=#C0C0C0`<br>`windows98:color.system.4=#808080`<br>`windows98:color.system.6=#000000`<br>`scss:_bevels.scss:$light: var(--color-system-02);` | `SHELL2.INF`; slot mapping README.md:824-827, src/styles/_bevels.scss:8-15; ButtonLight 223,223,223: audit:3369-3373 |
| Window, text and frame | Windows Standard | COLOR_WINDOW, COLOR_WINDOWTEXT, COLOR_WINDOWFRAME | `#FFFFFF`, `#000000`, `#000000` | Read | `windows98:color.window.document=#FFFFFF`<br>`windows98:color.black=#000000`<br>`windows98:color.window.border=#000000`<br>`windows98:color.outline=#000000` | `SHELL2.INF`; mapping README.md:824-829, AGENT-REFERENCE.md:8794-8798 |
| Selection | Windows Standard | COLOR_HIGHLIGHT, COLOR_HIGHLIGHTTEXT | `#000080`, white text | Read | `windows98:color.highlight=#000080`<br>`windows98:color.families.selection.text=#FFFFFF` | `SHELL2.INF`; AGENT-REFERENCE.md:8796-8797, 8830 |
| Active caption | Windows Standard | COLOR_ACTIVECAPTION, COLOR_GRADIENTACTIVECAPTION, COLOR_CAPTIONTEXT | a left-to-right gradient `#000080` to `#1084D0`, white text: USER's built-in gradient, which a fresh Windows 98 draws (the INF stores Windows Standard flat) | Read | `windows98:color.families.titleBar.active=#000080`<br>`windows98:color.families.titleBar.activeGradient=#1084D0`<br>`windows98:color.families.titleBar.text=#FFFFFF` | USER's built-in gradient, the INF storing Windows Standard flat (the file the gradient's colors were read from is not recorded): README.md:830-832, AGENT-REFERENCE.md:8799-8802; _Window.scss:19-22 |
| Inactive caption | Windows Standard | COLOR_INACTIVECAPTION, COLOR_GRADIENTINACTIVECAPTION, COLOR_INACTIVECAPTIONTEXT | `#808080` to `#B5B5B5`, `#C0C0C0` text; nothing else in an inactive window changes | Read | `windows98:color.families.titleBar.inactive=#808080`<br>`windows98:color.families.titleBar.inactiveGradient=#B5B5B5`<br>`windows98:color.families.titleBar.inactiveText=#C0C0C0` | README.md:830-832, AGENT-REFERENCE.md:8800-8802; WIG Ch.6 "Activating and Deactivating Windows" (p.80): _Window.scss:111-114 |
| Menu | Windows Standard | COLOR_MENU, COLOR_MENUTEXT, COLOR_GRAYTEXT | ButtonFace `#C0C0C0`, MenuText (ButtonText's token) `#000000`, unavailable items `#808080` | Read | `windows98:color.system.2=#C0C0C0`<br>`windows98:color.families.text.button=#000000`<br>`windows98:color.families.text.gray=#808080` | `SHELL2.INF`; _Menu.scss:29-43, _MenuBar.scss:68-75 |
| ToolTip | Windows Standard | COLOR_INFOBK, COLOR_INFOTEXT | `#000000` on `#FFFFE1` in a one-ring WindowFrame line | Read | `windows98:color.families.tooltip.face=#FFFFE1`<br>`windows98:color.families.tooltip.text=#000000` | `SHELL2.INF`; _BalloonHelp.scss:7-11, 31-34; AGENT-REFERENCE.md:8831-8832 |
| Sizing border | Windows Standard | COLOR_ACTIVEBORDER, COLOR_INACTIVEBORDER | `#C0C0C0` both | Read | `windows98:color.families.sizingBorder.active=#C0C0C0`<br>`windows98:color.families.sizingBorder.inactive=#C0C0C0` | `SHELL2.INF`; _Window.scss:15-16, AGENT-REFERENCE.md:8836-8838 |
| Desktop | Windows Standard | COLOR_BACKGROUND | teal `#008080`, no wallpaper or pattern | Read | `windows98:desktop.backgroundColor=#008080` | `SHELL2.INF` (Background): AGENT-REFERENCE.md:8798; _Desktop.scss:10-12 |
| Brick | Brick | (as above) | face `#C2BFA5`, Hilight `#8D8961`, a flat `#800000` caption, ToolTip `#800000` on `#E1E0D2`, caption Arial 12 bold, a 13-px scroll bar | Read | `windows98Brick:color.system.2=#C2BFA5`<br>`windows98Brick:color.highlight=#8D8961`<br>`windows98Brick:color.families.titleBar.active=#800000`<br>`windows98Brick:color.families.titleBar.activeGradient=#800000`<br>`windows98Brick:color.families.tooltip.text=#800000`<br>`windows98Brick:color.families.tooltip.face=#E1E0D2`<br>`windows98Brick:typography.families.caption.size=12`<br>`windows98Brick:measurements.window.scrollbarSize=13` | `SHELL2.INF`: src/ClassicyWindows98.test.ts:335-356 |
| High Contrast #1 | High Contrast #1 | COLOR_WINDOWTEXT, COLOR_BTNTEXT | yellow window text `#FFFF00`, white button and menu text `#FFFFFF` | Read | `windows98HighContrast1:color.black=#FFFF00`<br>`windows98HighContrast1:color.families.text.button=#FFFFFF` | `SHELL2.INF`: AGENT-REFERENCE.md:8833-8835 |
| High Contrast Black (extra large) | High Contrast Black (extra large) | COLOR_ACTIVEBORDER, NONCLIENTMETRICS | yellow `#FFFF00` active border, green `#00FF00` GrayText; caption 37 px in Arial 30; scroll bar 32; sizing border 6 (SM_CXFRAME 9) | Read | `windows98HighContrastBlackExtraLarge:color.families.sizingBorder.active=#FFFF00`<br>`windows98HighContrastBlackExtraLarge:color.families.text.gray=#00FF00`<br>`windows98HighContrastBlackExtraLarge:measurements.window.titleBarHeight=37`<br>`windows98HighContrastBlackExtraLarge:typography.families.caption.size=30`<br>`windows98HighContrastBlackExtraLarge:measurements.window.scrollbarSize=32`<br>`windows98HighContrastBlackExtraLarge:measurements.sizingBorder.width=6`<br>`windows98HighContrastBlackExtraLarge:measurements.sizingBorder.frame=9` | `SHELL2.INF`: AGENT-REFERENCE.md:8836-8838 (borders), 8929-8932 (`sizingBorder`); _Window.scss:8-10 |
| Rose (large) | Rose (large) | NONCLIENTMETRICS | caption 28 px in Times New Roman 23, not bold; sizing border 2 (SM_CXFRAME 5) | Read | `windows98RoseLarge:measurements.window.titleBarHeight=28`<br>`windows98RoseLarge:typography.families.caption.size=23`<br>`windows98RoseLarge:typography.families.caption.weight=400`<br>`windows98RoseLarge:measurements.sizingBorder.width=2`<br>`windows98RoseLarge:measurements.sizingBorder.frame=5` | `SHELL2.INF`: AGENT-REFERENCE.md:8929-8930 ("2 in Rose (large)"); _Window.scss:25-27 |

## Windows

| Element | Scheme | Windows name | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Window edge | all | `DrawEdge` EDGE_RAISED | two rings: ButtonLight then ButtonHilight at the top and left, ButtonDkShadow then ButtonShadow at the bottom and right (softer than a button's) | Documented | `scss:_bevels.scss:@mixin window-frame {`<br>`*:measurements.window.borderSize=1` | WIG Ch.13 "Window Border Style" (p.301, Figure 13.3), "Basic Border Styles" (pp.299-300): audit:3385-3386; _bevels.scss:103-112; _Window.scss:12-14 |
| Sizing frame | Windows Standard | SM_CXFRAME, iBorderWidth | 4 px: the 2-px edge, iBorderWidth (1) of ActiveBorder, 1 px of ButtonFace; SM_CXFRAME = 3 + iBorderWidth | Implementation | `windows98:measurements.sizingBorder.width=1`<br>`windows98:measurements.sizingBorder.frame=4` | iBorderWidth from `SHELL2.INF`; layering Wine's `draw_nc_frame`: _Window.scss:8-18; AGENT-REFERENCE.md:8808-8812 |
| Fixed (dialog) frame | all | SM_CXDLGFRAME | 3 rings: the edge and one ring of ButtonFace, no sizing border, on any window that cannot be sized | Documented | `scss:_Window.scss:$fixed-frame: calc(#{b.$b2} + #{b.$b});` | WIG Ch.6 "Window Frames" (p.76): _Window.scss:76-84 |
| Caption | Windows Standard | iCaptionHeight, SM_CYCAPTION | 18 px inside the frame, then 1 px of frame (SM_CYCAPTION's last row); title MS Sans Serif 8 bold (11 px, 700) | Read | `windows98:measurements.window.titleBarHeight=18`<br>`windows98:measurements.titleBar.gap=1`<br>`windows98:typography.families.caption.size=11`<br>`windows98:typography.families.caption.weight=700` | `SHELL2.INF` (iCaptionHeight, caption font): AGENT-REFERENCE.md:8805, 8817-8822; the gap Wine's `draw_nc_caption`: _Window.scss:57-58, AGENT-REFERENCE.md:8814 |
| Caption buttons | Windows Standard | SM_CXSIZE, SM_CYSIZE | 16 x 14 (SM_CXSIZE − 2 by SM_CYSIZE − 4), raised ButtonFace boxes, marks in ButtonText | Implementation | `windows98:measurements.titleBar.buttonWidth=16`<br>`windows98:measurements.titleBar.buttonHeight=14` | Wine's caption buttons: AGENT-REFERENCE.md:8806-8807; _Window.scss:28-37 |
| Caption button marks | all | DFC_CAPTION (Marlett) | in a 16 x 14 button: Close an 8 x 7 X of two-pixel diagonals at (4, 3), Maximize a 9 x 9 box with a two-row top at (3, 2), Minimize a 6 x 2 bar at (4, 9); doubled in a button 24 or more tall | Implementation | `scss:_Window.scss:$minimize: runs(("xxxxxx", "xxxxxx"), "x");`<br>`scss:_Window.scss:("xx....xx", ".xx..xx.", "..xxxx..", "...xx...", "..xxxx..", ".xx..xx.", "xx....xx"),`<br>`windows98:measurements.titleBar.markUnit=1`<br>`windows98RoseLarge:measurements.titleBar.markUnit=2` | the marks' pixels are recorded only as 98.css's SVGs tracing them; Wine's `draw_frame_caption` sizes them: _Window.scss:194-198, 32-37; AGENT-REFERENCE.md:8812-8813 |
| Tool window (palette) | Windows Standard | iSmCaptionHeight | a 15-px caption, its title in the small caption font, one 11 x 11 Close in every scheme with a 6 x 5 X | Implementation | `windows98:measurements.window.utilityTitleBarHeight=15`<br>`windows98:measurements.utilityTitleBar.buttonWidth=11`<br>`windows98:measurements.utilityTitleBar.buttonHeight=11`<br>`scss:_Window.scss:$close-small: runs(("xx..xx", ".xxxx.", "..xx..", ".xxxx.", "xx..xx"), "x");` | iSmCaptionHeight from `SHELL2.INF`; Wine's `draw_close_button`: _Window.scss:97-107, 249-251; AGENT-REFERENCE.md:8814-8816 |

## Menus

| Element | Scheme | Windows name | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Window menu bar | Windows Standard | iMenuHeight, SM_CYMENU | a row of ButtonFace above 18 px of titles, 19 px in all | Implementation | `windows98:measurements.menuBar.titleHeight=18` | iMenuHeight from `SHELL2.INF`; the extra row Wine's `calc_menu_bar_size`, `DrawMenuBarTemp`: _MenuBar.scss:13-26; AGENT-REFERENCE.md:8852-8856 |
| Menu frame | all | `DrawEdge` | the window edge's two rings and one ring of ButtonFace (3 px), no drop shadow | Documented | `scss:_Menu.scss:$frame: calc(#{b.$b2} + #{b.$b});` | WIG Ch.13 "Window Border Style" (p.301, menus): audit:3386; _Menu.scss:7-12, 60-63 |
| Menu separator | all | — | an etched line, ButtonShadow over ButtonHilight | Documented | `scss:_bevels.scss:@mixin etched {` | WIG Ch.13 "Grouping Border Style" (p.303): audit:3390; _Menu.scss:16-17 |
| Shortcut column | all | MENU_TAB_SPACE | the shortcuts in their own column, 8 px after the longest title | Implementation | `scss:_Menu.scss:$tab-space: px(8);` | Wine and ReactOS `MENU_TAB_SPACE`; WIG Ch.7 "Shortcut Keys in Menu Items" (p.110): _Menu.scss:22-24, 85-88 |

## Scroll bars

| Element | Scheme | Windows name | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Bar width | Windows Standard | iScrollWidth, SM_CXVSCROLL | 16 px (13 in Brick, 32 in the extra large High Contrast schemes) | Read | `windows98:measurements.window.scrollbarSize=16` | `SHELL2.INF` (iScrollWidth): AGENT-REFERENCE.md:8804-8805; _ScrollBar.scss:9-12 |
| Track | Windows Standard, Brick | COLOR_SCROLLBAR | the 50% checker of ButtonFace and ButtonHilight where ButtonHilight is the Window color; else the solid Scrollbar color (Brick `#E1E0D2`) | Implementation | `scss:_ScrollBar.scss:$checker: repeating-conic-gradient(b.$hilight 0 25%, b.$face 0 50%) 0 0 / px(2) px(2);`<br>`windows98:measurements.scrollBar.solidTrack=0`<br>`windows98Brick:measurements.scrollBar.solidTrack=1`<br>`windows98Brick:color.families.scrollBar.track=#E1E0D2` | Wine's `DEFWND_ControlColor` (CTLCOLOR_SCROLLBAR): _ScrollBar.scss:20-30; AGENT-REFERENCE.md:8924-8926 |
| Held track | all | `PatBlt` DSTINVERT | the page area on the pressed side of the thumb inverted: ButtonDkShadow and black | Implementation | `scss:_ScrollBar.scss:$checker-inverted: repeating-conic-gradient(b.$text 0 25%, b.$dkshadow 0 50%) 0 0 / px(2) px(2);` | Wine's `scroll.c` (`PatBlt DSTINVERT`): _ScrollBar.scss:31-41; README.md:862-866 |
| Arrow buttons | all | DFC_SCROLL | the button border style, a 7 x 4 WindowText triangle; pressed, flat (one ring of ButtonShadow) with the triangle a pixel down and right | Implementation | `scss:_bevels.scss:@mixin pressed-flat {`<br>`scss:_ScrollBar.scss:$arrow-up: runs(("...x...", "..xxx..", ".xxxxx.", "xxxxxxx"), "x");` | `DrawFrameControl`'s BF_SOFT, where WIG Ch.13 names the window style: audit:3476-3480; _ScrollBar.scss:13-19 |
| Thumb snap-back | all | — | a dragged thumb snaps back, the document with it, past 8 bar widths to the side or 2 past an end (128 and 32 px at 16) | Documented | `layout:scrollBar.liveSnapBack=true`<br>`layout:scrollBar.snapBackScale.across=8`<br>`layout:scrollBar.snapBackScale.along=2` | WIG Ch.6 "Scroll Box" (p.89); Wine's `point_in_scroll_rect`: AGENT-REFERENCE.md:8984-8988 |

## Buttons and controls

| Element | Scheme | Windows name | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Push button | Windows Standard | — | 23 px tall (14 dialog units), at least 75 wide (50 units) | Documented | `windows98:measurements.pushButton.height=23`<br>`windows98:measurements.button.minWidth=75` | WIG Ch.13 "Font and Size" (pp.310-311, Figure 13.23): audit:3400; _Button.scss:10-12 |
| Button bevel | all | `DrawEdge` | raised: ButtonHilight then ButtonLight at the top and left, ButtonDkShadow then ButtonShadow at the bottom and right; pressed, the rings swap and the label moves a pixel down and right | Documented | `scss:_bevels.scss:@mixin raised {`<br>`scss:_bevels.scss:@mixin pressed {` | WIG Ch.13 "Button Border Styles" (p.301, Figures 13.4-13.5), "Pressed Appearance" (pp.303-304): audit:3387, 3391; _bevels.scss:70-86 |
| Focus rectangle | Windows Standard | — | the dotted rectangle 3 px inside a push button (two rings of bevel, one of face) | Documented | `windows98:measurements.pushButton.focusInset=3` | WIG Ch.7 "Command Buttons", Table 7.4 (p.113): _Button.scss:24-31; Wine's `button.c` focus inset: README.md:862-866 |
| Toolbar buttons | Windows Standard, Windows 95 | TBSTYLE_FLAT | 24 x 22 (medium, small) and 32 x 30 (large); flat at rest in Windows 98, raised in Windows 95 | Documented | `windows98:measurements.toolbar.buttonWidth=24`<br>`windows98:measurements.toolbar.buttonHeight=22`<br>`windows98:measurements.toolbar.largeButtonWidth=32`<br>`windows98:measurements.toolbar.largeButtonHeight=30`<br>`windows98:measurements.toolbar.restBevel=0`<br>`windows95:measurements.toolbar.restBevel=1` | WIG Ch.7 (p.137), Ch.13 (p.311), Ch.7 "Toolbars and Status Bars" (p.136, Figure 7.34): audit:2098-2099, 4093; _Button.scss:46-66; AGENT-REFERENCE.md:8915-8920 |
| Check box | Windows Standard | DFCS_BUTTONCHECK | 13 px, Window white in the field border; a 7 x 7 WindowText check 3 px in; mixed, a ButtonFace/ButtonHilight checker with the mark in ButtonShadow | Implementation | `windows98:measurements.checkbox.size=13`<br>`scss:_Checkbox.scss:$check: runs(("......x", ".....xx", "x...xxx", "xx.xxx.", "xxxxx..", ".xxx...", "..x...."), "x");` | Wine's `uitools.c` (`DFC_ButtonCheck`, `UITOOLS_DrawCheckedRect`): _Checkbox.scss:4-33, 67-68 |
| Radio button | Windows Standard | DFCS_BUTTONRADIO | a 12-px circle of four arcs (ButtonShadow and ButtonDkShadow above left, ButtonHilight and ButtonLight below right), a 4 x 4 dot | Implementation | `windows98:measurements.radio.size=12`<br>`scss:_RadioInput.scss:".SDDWWWWDDH.",` | Wine's `uitools.c`: _RadioInput.scss:4-29 |
| Fields and lists | all | WS_EX_CLIENTEDGE | the field border: ButtonShadow then ButtonDkShadow at the top and left, ButtonHilight then ButtonLight at the bottom and right, around Window white | Documented | `scss:_bevels.scss:@mixin sunken {` | WIG Ch.13 "Field Border Style" (p.302, Figure 13.6): audit:3388; _bevels.scss:94-101 |
| List box rows | Windows Standard | — | 13 px, the 8-point MS Sans Serif row | Documented | `windows98:measurements.listBox.rowHeight=13` | WIG Ch.7 "Single Selection List Boxes" (p.120, Figure 7.13): _ListBox.scss:5-7; AGENT-REFERENCE.md:8915 |
| Dialog spacing | Windows Standard | dialog base units | 3 units between controls (4 px across, 5 down), 7 from the edge (11 px) | Documented | `windows98:measurements.layout.itemGap=4`<br>`windows98:measurements.control.labelGap=5`<br>`windows98:measurements.layout.dialogEdge=11` | WIG Ch.13 "Grouping and Spacing" (p.312): audit:3405 |
| Largest secondary window | Windows Standard | — | 415 px wide (234 dialog units) for message and input boxes | Documented | `windows98:measurements.dialog.alertMaxWidth=415`<br>`windows98:measurements.dialog.inputMaxWidth=415` | WIG Ch.13 "Font and Size" (p.311): audit:3402, 2344; AGENT-REFERENCE.md:8906-8908 |
| ToolTip placement and timing | Windows Standard | TTDT_INITIAL, TTDT_AUTOPOP, TTDT_RESHOW | 20 px under the pointer's hot spot; shown after 500 ms, hidden after 5000, reshown after 100 | Implementation | `windows98:measurements.tooltip.pointerOffset=20`<br>`layout:balloonHelp.delayMs=500`<br>`layout:balloonHelp.autoPopMs=5000`<br>`layout:balloonHelp.reshowMs=100` | Wine's `tooltips.c` (`TOOLTIPS_Show`; TTDT_AUTOMATIC): _BalloonHelp.scss:20-29; audit:4148; AGENT-REFERENCE.md:8851 |
| What's This? pop-up shadow | Windows Standard | — | the pop-up's box moved 6 px right and down, a 50% checker of WindowFrame | Documented | `windows98:measurements.tooltip.shadow=6` | WIG Ch.12, Figure 12.3, measured at 600 dpi: _BalloonHelp.scss:45-49 |
| Help jumps | all | JUMPCOLOR | green `#008000` underlined, in every scheme | Documented | `*:color.families.help.jump=#008000` | WIG Ch.12 "Jumps" (p.283); WinHelp's JUMPCOLOR (`winhlp32.exe` on the CD): _AppleGuide.scss:19-24 |

## Taskbar and Start menu

| Element | Scheme | Windows name | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Taskbar | Windows Standard | SM_CYSIZE | 28 px of ButtonFace with a raised top edge; everything in it 22 px tall (SM_CYSIZE 18 plus two edges), 2 px above the bottom | Implementation | `windows98:measurements.taskbar.height=28`<br>`windows98:measurements.taskbar.buttonHeight=22` | Wine's comctl32 and ReactOS's explorer: _Taskbar.scss:11-17; AGENT-REFERENCE.md:8857-8861; checked against Wine's `sysparams.c`: audit:4330 |
| Start button | Windows Standard | SM_CXSIZEFRAME | at least 54 px wide, its glyph 3 px in, 4 px before the window buttons | Implementation | `windows98:measurements.taskbar.startButtonWidth=54`<br>`windows98:measurements.taskbar.startGap=4`<br>`windows98:measurements.taskbar.buttonPaddingX=3` | ReactOS's explorer (task band placement): _Taskbar.scss:18-31; AGENT-REFERENCE.md:8862-8864 |
| Window buttons | Windows Standard | SM_CXMINIMIZED, BUTTON_SPACINGX | at most 160 wide, at least 22, 3 apart; rows the button height plus 3 | Implementation | `windows98:measurements.taskbar.buttonMaxWidth=160`<br>`windows98:measurements.taskbar.buttonMinWidth=22`<br>`windows98:measurements.taskbar.buttonGap=3` | ReactOS `UpdateButtonsSize`, comctl32 `BUTTON_SPACINGX`: _Taskbar.scss:32-37; row pitch from explorer.exe's `SysTabControl32`: audit:4329 |
| Active window button | Windows Standard, Brick | `TAB_EraseTabInterior` | pushed in over the ButtonHilight/ButtonFace checker; solid Scrollbar where ButtonHilight is not Window | Implementation | `windows98:measurements.taskbar.solidActive=0`<br>`windows98Brick:measurements.taskbar.solidActive=1` | Wine's comctl32 `TAB_EraseTabInterior`: _Taskbar.scss:37-47; AGENT-REFERENCE.md:8926-8928 |
| Status area | Windows Standard | ICON_BORDER, TRAY_CLOCK_WND_SPACING_X | one sunken ring; 16-px icons in 20-px cells; the clock 5 px in | Implementation | `windows98:measurements.taskbar.trayIconSize=16`<br>`windows98:measurements.taskbar.trayIconPitch=20`<br>`windows98:measurements.taskbar.clockPaddingX=5` | explorer's `ICON_BORDER`, ReactOS `TRAY_CLOCK_WND_SPACING_X`: _Taskbar.scss:78-89 |
| Quick Launch | Windows Standard | GRIPPER_WIDTH, DEFPAD_CX | flat 23-px buttons (a 16-px icon and DEFPAD_CX 7); each band led by a 3-px gripper 2 px in, 4 px before its toolbar and after it | Implementation | `windows98:measurements.taskbar.quickLaunchButtonWidth=23`<br>`windows98:measurements.taskbar.gripperWidth=3`<br>`windows98:measurements.taskbar.gripperInset=2`<br>`windows98:measurements.taskbar.gripperGap=4`<br>`windows98:measurements.taskbar.bandEndGap=4` | comctl32's rebar and toolbar: _Taskbar.scss:64-77 |
| Start menu banner | all | `explorer.exe` bitmap 157 | the "Windows98" bitmap, 21 x 233, every pixel kept, at the menu's foot with its first row stretched above; the same in every scheme | Read | `*:measurements.startMenu.bannerWidth=21`<br>`*:color.families.startMenu.banner=#0000FF`<br>`*:color.families.startMenu.bannerGradient=#000080`<br>`file:assets/art/explorer-bitmap-157.webp` | the CD's `explorer.exe` bitmap 157: inventory:406; stretch per ReactOS `CMenuDeskBar::_OnPaint`: _StartMenu.scss:115-119; colors AGENT-REFERENCE.md:8838-8841 |
| Start menu items | Windows Standard | — | first-level rows 32 px with 32-px icons, 2 px from the banner, 4 before the label | Implementation | `windows98:measurements.startMenu.itemHeight=32`<br>`windows98:measurements.startMenu.iconSize=32`<br>`windows98:measurements.startMenu.iconInset=2`<br>`windows98:measurements.startMenu.iconGap=4` | ReactOS's shell menu band: _StartMenu.scss:33-36 |
| Start button flag | all | `explorer.exe` bitmap 143 | 16 x 16, 4-bit, its `#C0C0C0` ground made clear (LR_LOADMAP3DCOLORS) | Read | `file:assets/art/explorer-bitmap-143.webp` | the CD's `explorer.exe` bitmap 143: inventory:13, 348; _Taskbar.scss:326-328 |
| Shell dialogs | Windows Standard | shell32 dialogs 1065, 1003, 1071 | Shut Down 317 px wide, Run 341, Log Off 282 (211, 227 and 188 dialog units at MS Sans Serif 8) | Read | `windows98:measurements.shellDialog.shutDownWidth=317`<br>`windows98:measurements.shellDialog.runWidth=341`<br>`windows98:measurements.shellDialog.logOffWidth=282` | Windows 98 SE's `shell32.dll` templates 1065, 1003, 1071: AGENT-REFERENCE.md:8886-8893 |
| Taskbar Properties preview | all | `explorer.exe` bitmaps 149-153 | the five bitmaps stacked (274 x 297), gray left clear for ButtonFace, dark gray ButtonShadow's mask | Read | `file:assets/art/taskbar-preview.webp`<br>`file:assets/art/taskbar-preview-shadow.webp` | the CD's `explorer.exe` bitmaps 149-153: inventory:407-408 |

## Desktop and assets

| Element | Scheme | Windows name | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Desktop icons | Windows Standard | — | 32-px icons, labels in the scheme's icon font at 11 px | Read | `windows98:desktop.iconSize=32`<br>`windows98:desktop.iconFontSize=11` | the icon font from `SHELL2.INF`: AGENT-REFERENCE.md:8817-8819; _Desktop.scss:33-36 |
| Icons | all | `RT_GROUP_ICON` | each group's 32- and 16-px images at its highest depth, AND mask made alpha (My Computer `explorer.exe` #100, Windows logo `user.exe` #105, Recycle Bin `shell32.dll` #32/#33, …) | Read | `file:assets/icons/user-105-32.webp`<br>`file:assets/icons/shell32-32-32.webp` | the CD's binaries: inventory:9, 11, 23-32 (checked by src/assets/windows98Inventory.test.ts) |
| Shortcut overlay | all | `shell32.dll` #30 | the arrow box, drawn the icon's size | Read | `file:assets/icons/shell32-30-32.webp` | `shell32.dll` #30: inventory:354; _Desktop.scss:41-45 |
| Cursors | all | `user.exe` `RT_GROUP_CURSOR` | the system cursors at their own hotspots (arrow 100 at 0, 0); inverting pixels drawn black | Read | `file:assets/cursors/user-cursor-100.png` | `user.exe` cursors: inventory:17, 411-417 |
| Wallpapers | all | `WIN98_22.CAB` | the nineteen of Setup, Desktop Wallpaper and `setup.bmp`, every pixel kept; no scheme names one | Read | `file:assets/wallpapers/clouds.webp`<br>`file:assets/wallpapers/setup.webp` | `WIN98_22.CAB`: inventory:15, 482-484 |
| Desktop patterns | all | `shell.inf` `[patterns.inis]` | nineteen 8 x 8 tiles from their eight bytes, black on clear over Background | Read | `file:assets/wallpapers/pattern-bricks.webp` | `shell.inf`: inventory:15, 508-510 |
| Sounds | all | `MMOPT.INF`, `MOTOWN.INF` | the CD's WAVs from `C:\WINDOWS\MEDIA`, mapped as the default scheme maps the events (Default sound Ding, alert boxes Chord, Start Windows The Microsoft Sound) | Read | `*:sound.pack=windows98`<br>`file:assets/sounds/windows98/sprites/ClassicyAlertDing.wav`<br>`file:assets/sounds/windows98/sprites/ClassicyBoot.wav` | the CD's WAVs, `MMOPT.INF`/`MOTOWN.INF`: inventory:458-462 |
| Screen savers | all | `.scr` files | seven ports (3D Pipes, Blank Screen, Curves and Colors, Flying Through Space, Flying Windows, Mystify Your Mind, Scrolling Marquee), their options and defaults the files' own, ticking on the 55 ms timer; Blank Screen the default | Read | `src:screenSavers/windows98SaverTimer.ts:export const WINDOWS98_TIMER_TICK_MS = 55;`<br>`src:screenSavers/windows98ScreenSavers.ts:export const WINDOWS98_DEFAULT_SCREEN_SAVER = "blank-screen";`<br>`file:screenSavers/Pipes/pipes-texture.webp` | each `.scr`'s `RT_DIALOG` 2003 and `control.ini` reader: inventory:534-536; src/screenSavers/windows98SaverTimer.ts:1-12 |

## Adapted

| Element | Scheme | Windows name | Value | Status | Pinned | Source |
| --- | --- | --- | --- | --- | --- | --- |
| Interface font | all | MS Sans Serif (`sserife.fon`) | R95 Sans Serif first: Windows 95's own `SSERIFE.FON` bitmaps (8 pt, 96 dpi) as R95 Fonts converted them, rebuilt at an 11 px em with GDI's overstruck bold by `bin/convert-r95-font.ts`; then 98.css's woff2 of lou's FontStruct "MS Sans Serif" (CC BY-SA 3.0), which draws the 26 characters the bitmap font never had; 11 px (8 pt at 96 dpi), unsmoothed, in place of the bitmap face no browser loads | Adapted | `*:typography.ui="R95 Sans Serif", "Pixelated MS Sans Serif", "MS Sans Serif", "Microsoft Sans Serif", Tahoma, Arial, sans-serif`<br>`*:typography.uiSize=11`<br>`file:assets/fonts/R95SansSerif-normal-normal.woff2`<br>`file:assets/fonts/PixelatedMSSansSerif-normal-normal.woff2`<br>`scss:_Desktop.scss:-webkit-font-smoothing: none;` | inventory:449-456; src/assets/fonts/r95-readme.txt, src/assets/fonts/font-readme.txt; README.md:625-629, 1110-1130; WIG Ch.13 "Font and Size" (p.310): audit:3398 |
| Monospaced font | all | Fixedsys (`vgafix.fon`) | named first and not shipped: the host's Fixedsys, Lucida Console or Courier New draws it | Adapted | `*:typography.mono="Fixedsys", "Lucida Console", "Courier New", monospace` | inventory:449-450 |

## Departures from the WIG

Where Windows 98 as shipped draws otherwise than the 1995 Guidelines' text,
the package follows Windows 98; each is a recorded decision in the audit.

| Element | Windows 98 SE (the package) | WIG (1995) |
| --- | --- | --- |
| Raised outer border's light side | ButtonLight `#DFDFDF`, a role Windows 98's schemes separate from the face (audit:3370-3375) | "button face" (Ch.13 "Basic Border Styles", pp.299-300) |
| Scroll arrow buttons | the button border style, as `DrawFrameControl`'s `BF_SOFT` draws it (audit:3476-3480) | the window border style (Ch.13, pp.299-300) |
| Scroll bar with nothing to scroll | no scroll box: the halftone shaft and embossed arrows of a disabled bar, `ESB_DISABLE_BOTH` (audit:776-781) | the scroll box fills the bar (Ch.6 "Scroll Box", p.88) |
| Active caption | a gradient, `#000080` to `#1084D0` in Windows Standard (audit:551-552) | not in the 1995 text: Windows 95's caption is flat |
| Toolbar buttons | flat at rest in Windows 98's schemes, raised in the Windows 95 theme (`toolbar.restBevel`; audit:2099, 4299-4300) | raised 3-D buttons (Ch.7 "Toolbars and Status Bars", p.136, Figure 7.34) |
