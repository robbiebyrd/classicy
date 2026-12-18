import{j as e,t as X,C as U,Z as ie,d as J}from"./iframe-Dmw-YIHH.js";import{S as r,a as ce}from"./helpers-CtthtpQ2.js";import{w as G,u as H,o as p,W as o,h as Y,a as $,i as ee,n as de,b as ne,c as pe,d as q,e as le}from"./windows98-BaDdu28d.js";import"./preload-helper-D1xGrsru.js";import"./index-BYGbf70b.js";const ke={title:"Appearance/Windows 98/Shell",parameters:{...G,docs:{...G.docs,description:{component:`The Windows shell: the taskbar, the Start menu, the status area and the
shell's own dialogs. The Windows 98 package draws them where Platinum and
System 7 have a menu bar across the screen and a Control Strip.

A person starts apps from the Start menu and switches windows with the
taskbar's buttons. Each window carries its own menu bar.`}}}},t="storybook-notepad.app",L="storybook-paint.app",V="storybook-phone-dialer.app",me=[{id:"notepad-file",title:"File",menuChildren:[{id:"notepad-new",title:"New"},{id:"notepad-open",title:"Open..."},{id:"notepad-save",title:"Save"},{id:"notepad-save-as",title:"Save As..."},{id:"notepad-file-divider"},{id:"notepad-exit",title:"Exit"}]},{id:"notepad-edit",title:"Edit",menuChildren:[{id:"notepad-undo",title:"Undo"},{id:"notepad-edit-divider"},{id:"notepad-cut",title:"Cut"},{id:"notepad-copy",title:"Copy"},{id:"notepad-paste",title:"Paste"},{id:"notepad-delete",title:"Delete"},{id:"notepad-edit-divider-2"},{id:"notepad-select-all",title:"Select All"},{id:"notepad-time-date",title:"Time/Date"}]},{id:"notepad-search",title:"Search",menuChildren:[{id:"notepad-find",title:"Find..."},{id:"notepad-find-next",title:"Find Next"}]}],ue=[{id:"paint-file",title:"File",menuChildren:[{id:"paint-new",title:"New"},{id:"paint-exit",title:"Exit"}]},{id:"paint-image",title:"Image",menuChildren:[{id:"paint-flip",title:"Flip/Rotate..."},{id:"paint-stretch",title:"Stretch/Skew..."}]}];function i({position:n=[60,40]}){return e.jsx(r,{id:t,name:"Notepad",children:e.jsx(U,{id:"notepad",appId:t,title:"Untitled - Notepad",initialSize:[420,240],initialPosition:n,appMenu:me,children:e.jsx("div",{style:{padding:"calc(var(--window-padding-size) * 2)"},children:e.jsx("p",{children:"A document window under the Windows 98 shell."})})})})}function K(){return e.jsx(r,{id:L,name:"Paint",children:e.jsx(U,{id:"paint",appId:L,title:"untitled - Paint",initialSize:[360,220],initialPosition:[300,120],appMenu:ue,children:e.jsx("div",{style:{padding:"calc(var(--window-padding-size) * 2)"},children:e.jsx("p",{children:"Minimized: only its taskbar button shows it."})})})})}function ae(){return e.jsx(r,{id:V,name:"Phone Dialer",children:e.jsx(U,{id:"dialer",appId:V,title:"Phone Dialer",initialSize:[220,160],initialPosition:[520,200],resizable:!1,zoomable:!1,children:e.jsxs("div",{style:{padding:"calc(var(--window-padding-size) * 2)"},children:[e.jsx(J,{isDefault:!0,children:"Dial"}),e.jsx(J,{children:"Hang Up"})]})})})}const Q=[t,"notepad"],se=[L,"paint"],te=[V,"dialer"];function s({children:n}){return e.jsxs($,{windows:[Q,se,te],steps:[{appId:L,windowId:"paint",command:{type:"minimize"}},{appId:t,windowId:"notepad",command:{type:"activate"}}],children:[e.jsx(i,{}),e.jsx(K,{}),e.jsx(ae,{}),n]})}const l={render:()=>e.jsx(s,{})},m={render:()=>e.jsx(s,{}),play:async({canvasElement:n})=>{await p(n.ownerDocument,["start-menu_programs"])}},u={render:()=>e.jsx(s,{}),play:async({canvasElement:n})=>{await q(n.ownerDocument,"Appearance",2)}},h={render:()=>e.jsx(s,{}),play:async({canvasElement:n})=>{await q(n.ownerDocument,"Volume",2)}},w={render:()=>e.jsx(s,{}),play:async({canvasElement:n})=>{await q(n.ownerDocument,"Volume",1)}},y={render:()=>e.jsx(i,{position:[120,60]}),play:async({canvasElement:n})=>{await le(n.ownerDocument,t,"notepad","help-menu")}},g={render:()=>e.jsxs($,{windows:[Q,te],steps:[{appId:t,windowId:"notepad",command:{type:"maximize"}}],children:[e.jsx(ae,{}),e.jsx(i,{})]})},S={render:()=>e.jsx($,{windows:[Q],steps:[{appId:t,windowId:"notepad",command:{type:"systemMenu"}}],children:e.jsx(i,{position:[120,60]})}),play:async({canvasElement:n})=>{await H(n.ownerDocument,".classicyContextMenuWrapper")}};function Z({alertType:n,label:a,message:oe,buttons:re}){return e.jsx(r,{id:t,name:"Notepad",children:e.jsx(X,{id:`message-box-${n}`,appId:t,title:"Notepad",alertType:n,label:a,message:oe,buttons:re})})}const b={render:()=>e.jsx(Z,{alertType:"note",label:"Finished searching the document."})},D={render:()=>e.jsx(Z,{alertType:"caution",label:"The text in the Untitled file has changed.",message:"Do you want to save the changes?",buttons:[{id:"yes",label:"Yes",role:"default"},{id:"no",label:"No"},{id:"cancel",label:"Cancel",role:"cancel"}]})},T={render:()=>e.jsx(Z,{alertType:"stop",label:"Cannot find the A:\\ drive.",message:"Make sure a disk is in the drive and the drive door is closed."})},c=ee("windows95",()=>e.jsx(s,{})),d=ee("windows98RainyDay",()=>e.jsx(s,{})),k={render:()=>e.jsx(s,{}),play:async({canvasElement:n})=>{await ne(n.ownerDocument)}},x={render:()=>e.jsxs(e.Fragment,{children:[e.jsx(ie,{id:"storybook-browser.app",name:"Web Browser",icon:ce,showInQuickLaunch:!0,showDesktopIcon:!1}),e.jsx(s,{})]}),play:async({canvasElement:n})=>{await Y(n.ownerDocument,'.classicyTaskbarQuickLaunch button[aria-label="Web Browser"]')}},he=48,W={render:()=>e.jsx(r,{id:t,name:"Notepad",children:Array.from({length:he},(n,a)=>e.jsx(U,{id:`notepad-${a+1}`,appId:t,title:`Document ${a+1} - Notepad`,initialSize:[300,140],initialPosition:[40+a%12*20,30+a%12*20],children:e.jsx("div",{style:{padding:"calc(var(--window-padding-size) * 2)"},children:e.jsxs("p",{children:["Document ",a+1]})})},a))})},A={render:()=>e.jsx(o,{actions:[{type:"ClassicyDesktopShowSystemDialog",dialog:"shutDown"}],children:e.jsx(s,{})})},C={render:()=>e.jsx(o,{actions:[{type:"ClassicyDesktopTaskbarAddRunCommand",command:"Macintosh HD:Documents"},{type:"ClassicyDesktopTaskbarAddRunCommand",command:"Notepad"},{type:"ClassicyDesktopShowSystemDialog",dialog:"run"}],children:e.jsx(s,{})})},we=["Macintosh HD:Documents:Read Me.txt","Macintosh HD:Documents:The Oregon Trail.stack","Macintosh HD:Videos:BuckBunny.mov"],v={render:()=>e.jsx(s,{}),play:async({canvasElement:n})=>{de(we),await p(n.ownerDocument,["start-menu_documents"])}},f={parameters:{classicy:{...G.classicy,userName:"Guest"}},render:()=>e.jsx(s,{}),play:async({canvasElement:n})=>{await p(n.ownerDocument)}},N={parameters:{classicy:{...G.classicy,userName:"Guest"}},render:()=>e.jsx(o,{actions:[{type:"ClassicyDesktopShowSystemDialog",dialog:"logOff"}],children:e.jsx(s,{})})},I={render:()=>e.jsxs($,{windows:[Q,se],steps:[{appId:t,windowId:"notepad",command:{type:"activate"}},{action:{type:"ClassicyAppRequestAttention",app:{id:L}}}],children:[e.jsx(K,{}),e.jsx(i,{})]})},M={render:()=>e.jsx(s,{}),play:async({canvasElement:n})=>{await Y(n.ownerDocument,".classicyTaskbarStart")}},j={render:()=>e.jsx(i,{position:[120,60]}),play:async({canvasElement:n})=>{await Y(n.ownerDocument,".classicyWindow.active .classicyWindowCloseBox")}},E={render:()=>e.jsx(s,{}),play:async({canvasElement:n})=>{const a=n.ownerDocument;await ne(a),await pe(a,"taskbar-properties"),await H(a,".classicyTaskbarProperties")}},O={render:()=>e.jsx(o,{actions:[{type:"ClassicyDesktopTaskbarSetEdge",edge:"left"}],children:e.jsx(s,{})})},P={render:()=>e.jsx(o,{actions:[{type:"ClassicyDesktopTaskbarSetEdge",edge:"top"}],children:e.jsx(s,{})}),play:async({canvasElement:n})=>{await p(n.ownerDocument)}},_={render:()=>e.jsx(o,{actions:[{type:"ClassicyDesktopTaskbarSetOptions",options:{autoHide:!0}}],children:e.jsx(s,{})})},B={render:()=>e.jsx(o,{actions:[{type:"ClassicyDesktopTaskbarSetOptions",options:{smallStartMenuIcons:!0}}],children:e.jsx(s,{})}),play:async({canvasElement:n})=>{await p(n.ownerDocument)}},ye=10,z={render:()=>e.jsx(o,{actions:[{type:"ClassicyDesktopTaskbarSetSize",edge:"bottom",size:2}],children:e.jsx(r,{id:t,name:"Notepad",children:Array.from({length:ye},(n,a)=>e.jsx(U,{id:`notepad-row-${a+1}`,appId:t,title:`Letter ${a+1} - Notepad`,initialSize:[300,140],initialPosition:[40+a*24,30+a*20],children:e.jsx("div",{style:{padding:"calc(var(--window-padding-size) * 2)"},children:e.jsxs("p",{children:["Letter ",a+1]})})},a))})})},R={render:()=>e.jsxs(e.Fragment,{children:[e.jsx(K,{}),e.jsx(i,{}),e.jsx(r,{id:t,name:"Notepad",children:e.jsx(X,{id:"notepad-save-changes",appId:t,movable:!0,alertType:"caution",title:"Notepad",label:"The text in the Untitled file has changed.",message:"Do you want to save the changes?",buttons:[{id:"yes",label:"Yes",role:"default"},{id:"no",label:"No"},{id:"cancel",label:"Cancel",role:"cancel"}]})})]}),play:async({canvasElement:n})=>{const a=n.ownerDocument;await H(a,".classicyAlert[role='alertdialog']"),await p(a)}},F={render:()=>e.jsx(o,{actions:[{type:"ClassicyAppFinderOpenShellFolder",folder:"myComputer"},{type:"ClassicyAppFinderOpenShellFolder",folder:"controlPanel"}]}),play:async({canvasElement:n})=>{const a=n.ownerDocument;await H(a,"[id$='finder_control_panel']")}};c.__docgenInfo={description:'The three-window taskbar under the "Windows 95" scheme.',methods:[],displayName:"Windows95Scheme"};d.__docgenInfo={description:'The three-window taskbar under the classic "Rainy Day" scheme.',methods:[],displayName:"RainyDayScheme"};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  render: () => <ThreeWindows />
}`,...l.parameters?.docs?.source},description:{story:"The taskbar with three windows: one active, one minimized.",...l.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  render: () => <ThreeWindows />,
  play: async ({
    canvasElement
  }) => {
    await openStartMenu(canvasElement.ownerDocument, ["start-menu_programs"]);
  }
}`,...m.parameters?.docs?.source},description:{story:"The Start menu open (WIG Ch.3, Figure 3.1), with Programs open.",...m.parameters?.docs?.description}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  render: () => <ThreeWindows />,
  play: async ({
    canvasElement
  }) => {
    await openTrayIcon(canvasElement.ownerDocument, "Appearance", 2);
  }
}`,...u.parameters?.docs?.source},description:{story:`A notification icon's menu: button 2 on the status area's Appearance icon
(WIG Ch.10 "Taskbar Integration", p.211).`,...u.parameters?.docs?.description}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  render: () => <ThreeWindows />,
  play: async ({
    canvasElement
  }) => {
    await openTrayIcon(canvasElement.ownerDocument, "Volume", 2);
  }
}`,...h.parameters?.docs?.source},description:{story:`The volume icon's menu: button 2 on it, Windows 98 SE's "Open Volume
Controls" alone, bold, the command its double-click runs (shell
addendum B3; WIG Ch.10 "Status Notification", p.212).`,...h.parameters?.docs?.description}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  render: () => <ThreeWindows />,
  play: async ({
    canvasElement
  }) => {
    await openTrayIcon(canvasElement.ownerDocument, "Volume", 1);
  }
}`,...w.parameters?.docs?.source},description:{story:"The Sound icon's volume panel: button 1 on it (WIG Ch.10, p.212).",...w.parameters?.docs?.description}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  render: () => <Notepad position={[120, 60]} />,
  play: async ({
    canvasElement
  }) => {
    await openWindowMenu(canvasElement.ownerDocument, NOTEPAD, "notepad", "help-menu");
  }
}`,...y.parameters?.docs?.source},description:{story:`A window's own menu bar with Help open: under the shell every window bar
ends with Help, the system's items, then the app's (WIG Ch.7, p.110).`,...y.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  render: () => <WhenWindowsOpen windows={[NOTEPAD_WINDOW, DIALER_WINDOW]} steps={[{
    appId: NOTEPAD,
    windowId: "notepad",
    command: {
      type: "maximize"
    }
  }]}>
            <PhoneDialer />
            <Notepad />
        </WhenWindowsOpen>
}`,...g.parameters?.docs?.source},description:{story:`A maximized window: its content takes the work area, the taskbar's band
left clear, and the Maximize box reads Restore (WIG Ch.6, p.80).`,...g.parameters?.docs?.description}}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  render: () => <WhenWindowsOpen windows={[NOTEPAD_WINDOW]} steps={[{
    appId: NOTEPAD,
    windowId: "notepad",
    command: {
      type: "systemMenu"
    }
  }]}>
            <Notepad position={[120, 60]} />
        </WhenWindowsOpen>,
  play: async ({
    canvasElement
  }) => {
    await untilSelector(canvasElement.ownerDocument, ".classicyContextMenuWrapper");
  }
}`,...S.parameters?.docs?.source},description:{story:`The window pop-up (system) menu, dropped from the caption's icon as
ALT+SPACE drops it (WIG Ch.7, p.102).`,...S.parameters?.docs?.description}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  render: () => <MessageBox alertType="note" label="Finished searching the document." />
}`,...b.parameters?.docs?.source},description:{story:`An informational message box (WIG Ch.8, Table 8.1 and Figure 8.17): the
results of a command, acknowledged with OK.`,...b.parameters?.docs?.description}}};D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  render: () => <MessageBox alertType="caution" label="The text in the Untitled file has changed." message="Do you want to save the changes?" buttons={[{
    id: "yes",
    label: "Yes",
    role: "default"
  }, {
    id: "no",
    label: "No"
  }, {
    id: "cancel",
    label: "Cancel",
    role: "cancel"
  }]} />
}`,...D.parameters?.docs?.source},description:{story:`A warning message box (Figure 8.17): a decision before proceeding, here
phrased as a question, with Yes, No and Cancel.`,...D.parameters?.docs?.description}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  render: () => <MessageBox alertType="stop" label="Cannot find the A:\\ drive." message="Make sure a disk is in the drive and the drive door is closed." />
}`,...T.parameters?.docs?.source},description:{story:`A critical message box (Figure 8.17): a serious problem that stops the
work until it is corrected.`,...T.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:'inScheme("windows95", () => <ThreeWindows />)',...c.parameters?.docs?.source},description:{story:'The three-window taskbar under the "Windows 95" scheme.',...c.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:'inScheme("windows98RainyDay", () => <ThreeWindows />)',...d.parameters?.docs?.source},description:{story:'The three-window taskbar under the classic "Rainy Day" scheme.',...d.parameters?.docs?.description}}};k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  render: () => <ThreeWindows />,
  play: async ({
    canvasElement
  }) => {
    await openTaskbarMenu(canvasElement.ownerDocument);
  }
}`,...k.parameters?.docs?.source},description:{story:`The taskbar's own menu: button 2 on its band (Toolbars, Cascade, Tile,
Minimize All Windows, Properties; Windows 98 SE's explorer.exe menu 205).`,...k.parameters?.docs?.description}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  render: () => <>
            <ClassicyApp id="storybook-browser.app" name="Web Browser" icon={SB_ICON} showInQuickLaunch showDesktopIcon={false} />
            <ThreeWindows />
        </>,
  play: async ({
    canvasElement
  }) => {
    await hoverForTooltip(canvasElement.ownerDocument, '.classicyTaskbarQuickLaunch button[aria-label="Web Browser"]');
  }
}`,...x.parameters?.docs?.source},description:{story:"Quick Launch, after the Start button: Show Desktop, the Finder, and an app\nthe host marks with `showInQuickLaunch`; each button names itself in a\ntooltip.",...x.parameters?.docs?.description}}};W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id={NOTEPAD} name="Notepad">
            {Array.from({
      length: PAGED_WINDOW_COUNT
    }, (_, i) => <ClassicyWindow
    // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list of windows
    key={i} id={\`notepad-\${i + 1}\`} appId={NOTEPAD} title={\`Document \${i + 1} - Notepad\`} initialSize={[300, 140]} initialPosition={[40 + i % 12 * 20, 30 + i % 12 * 20]}>
                    <div style={{
        padding: "calc(var(--window-padding-size) * 2)"
      }}>
                        <p>Document {i + 1}</p>
                    </div>
                </ClassicyWindow>)}
        </StoryApp>
}`,...W.parameters?.docs?.source},description:{story:"Task-band paging: more windows than one row holds at the buttons' least\nwidth, paged a row at a time behind the up/down control, the active\nwindow's row shown (ReactOS's `CTaskSwitchWnd::UpdateButtonsSize`).",...W.parameters?.docs?.description}}};A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  render: () => <WithActions actions={[{
    type: "ClassicyDesktopShowSystemDialog",
    dialog: "shutDown"
  }]}>
            <ThreeWindows />
        </WithActions>
}`,...A.parameters?.docs?.source},description:{story:"Shut Down Windows over the dimmed screen (shell32.dll's dialog 1065).",...A.parameters?.docs?.description}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  render: () => <WithActions actions={[{
    type: "ClassicyDesktopTaskbarAddRunCommand",
    command: "Macintosh HD:Documents"
  }, {
    type: "ClassicyDesktopTaskbarAddRunCommand",
    command: "Notepad"
  }, {
    type: "ClassicyDesktopShowSystemDialog",
    dialog: "run"
  }]}>
            <ThreeWindows />
        </WithActions>
}`,...C.parameters?.docs?.source},description:{story:"Run, at the work area's lower left, with a history (shell32.dll's 1003).",...C.parameters?.docs?.description}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  render: () => <ThreeWindows />,
  play: async ({
    canvasElement
  }) => {
    noteRecentDocuments(RECENT_DOCUMENTS);
    await openStartMenu(canvasElement.ownerDocument, ["start-menu_documents"]);
  }
}`,...v.parameters?.docs?.source},description:{story:"Start \u25B8 Documents: the documents opened this session, by name.",...v.parameters?.docs?.description}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  parameters: {
    classicy: {
      ...windows98Parameters.classicy,
      userName: "Guest"
    }
  },
  render: () => <ThreeWindows />,
  play: async ({
    canvasElement
  }) => {
    await openStartMenu(canvasElement.ownerDocument);
  }
}`,...f.parameters?.docs?.source},description:{story:"Start \u25B8 Log Off <name>\u2026, shown for a host that names its user\n(`ClassicyDesktop`'s `userName`, here `parameters.classicy.userName`).",...f.parameters?.docs?.description}}};N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  parameters: {
    classicy: {
      ...windows98Parameters.classicy,
      userName: "Guest"
    }
  },
  render: () => <WithActions actions={[{
    type: "ClassicyDesktopShowSystemDialog",
    dialog: "logOff"
  }]}>
            <ThreeWindows />
        </WithActions>
}`,...N.parameters?.docs?.source},description:{story:"Log Off Windows over the dimmed screen (shell32.dll's dialog 1071).",...N.parameters?.docs?.description}}};I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  render: () => <WhenWindowsOpen windows={[NOTEPAD_WINDOW, PAINT_WINDOW]} steps={[{
    appId: NOTEPAD,
    windowId: "notepad",
    command: {
      type: "activate"
    }
  }, {
    action: {
      type: "ClassicyAppRequestAttention",
      app: {
        id: PAINT
      }
    }
  }]}>
            <Paint />
            <Notepad />
        </WhenWindowsOpen>
}`,...I.parameters?.docs?.source},description:{story:`A background application asking for the user (WIG Ch.10 "Message
Notification", p.212, Figure 10.3): its taskbar button flashes, then holds
the highlight, until the user activates it.`,...I.parameters?.docs?.description}}};M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
  render: () => <ThreeWindows />,
  play: async ({
    canvasElement
  }) => {
    await hoverForTooltip(canvasElement.ownerDocument, ".classicyTaskbarStart");
  }
}`,...M.parameters?.docs?.source},description:{story:`The Start button's tooltip, "Click here to begin." (explorer.exe).`,...M.parameters?.docs?.description}}};j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  render: () => <Notepad position={[120, 60]} />,
  play: async ({
    canvasElement
  }) => {
    await hoverForTooltip(canvasElement.ownerDocument, ".classicyWindow.active .classicyWindowCloseBox");
  }
}`,...j.parameters?.docs?.source},description:{story:"A caption button's tooltip: the active window's Close box.",...j.parameters?.docs?.description}}};E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  render: () => <ThreeWindows />,
  play: async ({
    canvasElement
  }) => {
    const doc = canvasElement.ownerDocument;
    await openTaskbarMenu(doc);
    await chooseMenuItem(doc, "taskbar-properties");
    await untilSelector(doc, ".classicyTaskbarProperties");
  }
}`,...E.parameters?.docs?.source},description:{story:`Taskbar Properties, from the taskbar menu's Properties: Always on top,
Auto hide, Show small icons in Start menu, Show Clock.`,...E.parameters?.docs?.description}}};O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  render: () => <WithActions actions={[{
    type: "ClassicyDesktopTaskbarSetEdge",
    edge: "left"
  }]}>
            <ThreeWindows />
        </WithActions>
}`,...O.parameters?.docs?.source},description:{story:"Docked to the left edge: the buttons stack, the work area follows.",...O.parameters?.docs?.description}}};P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  render: () => <WithActions actions={[{
    type: "ClassicyDesktopTaskbarSetEdge",
    edge: "top"
  }]}>
            <ThreeWindows />
        </WithActions>,
  play: async ({
    canvasElement
  }) => {
    await openStartMenu(canvasElement.ownerDocument);
  }
}`,...P.parameters?.docs?.source},description:{story:"Docked to the top edge, the Start menu opening below the Start button.",...P.parameters?.docs?.description}}};_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  render: () => <WithActions actions={[{
    type: "ClassicyDesktopTaskbarSetOptions",
    options: {
      autoHide: true
    }
  }]}>
            <ThreeWindows />
        </WithActions>
}`,..._.parameters?.docs?.source},description:{story:"Auto hide: the taskbar slides off its edge but for a 2 px strip.",..._.parameters?.docs?.description}}};B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  render: () => <WithActions actions={[{
    type: "ClassicyDesktopTaskbarSetOptions",
    options: {
      smallStartMenuIcons: true
    }
  }]}>
            <ThreeWindows />
        </WithActions>,
  play: async ({
    canvasElement
  }) => {
    await openStartMenu(canvasElement.ownerDocument);
  }
}`,...B.parameters?.docs?.source},description:{story:"Show small icons in Start menu: small icons, no banner.",...B.parameters?.docs?.description}}};z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  render: () => <WithActions actions={[{
    type: "ClassicyDesktopTaskbarSetSize",
    edge: "bottom",
    size: 2
  }]}>
            <StoryApp id={NOTEPAD} name="Notepad">
                {Array.from({
        length: MULTI_ROW_WINDOW_COUNT
      }, (_, i) => <ClassicyWindow
      // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list of windows
      key={i} id={\`notepad-row-\${i + 1}\`} appId={NOTEPAD} title={\`Letter \${i + 1} - Notepad\`} initialSize={[300, 140]} initialPosition={[40 + i * 24, 30 + i * 20]}>
                        <div style={{
          padding: "calc(var(--window-padding-size) * 2)"
        }}>
                            <p>Letter {i + 1}</p>
                        </div>
                    </ClassicyWindow>)}
            </StoryApp>
        </WithActions>
}`,...z.parameters?.docs?.source},description:{story:"The taskbar sized to two rows by a drag of its inner edge (the shell\naddendum's B5, `ClassicyDesktopTaskbarSetSize`): the window buttons wrap\nonto the second row, a row's pitch the button height plus the 3 px\nbetween rows of comctl32's button-style tab control (Wine's\n`BUTTON_SPACINGY`), which Windows 98 SE's task band is.",...z.parameters?.docs?.description}}};R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  render: () => <>
            <Paint />
            <Notepad />
            <StoryApp id={NOTEPAD} name="Notepad">
                <ClassicyAlert id="notepad-save-changes" appId={NOTEPAD}
      // A movable box is a plain modal, so application-modal here
      // (a non-movable alert is \`type="error"\`, which keeps the
      // desktop-wide scrim under every package).
      movable alertType="caution" title="Notepad" label="The text in the Untitled file has changed." message="Do you want to save the changes?" buttons={[{
        id: "yes",
        label: "Yes",
        role: "default"
      }, {
        id: "no",
        label: "No"
      }, {
        id: "cancel",
        label: "Cancel",
        role: "cancel"
      }]} />
            </StoryApp>
        </>,
  play: async ({
    canvasElement
  }) => {
    const doc = canvasElement.ownerDocument;
    await untilSelector(doc, ".classicyAlert[role='alertdialog']");
    await openStartMenu(doc);
  }
}`,...R.parameters?.docs?.source},description:{story:`An application-modal message box (the shell addendum's B18, layout
\`dialog.modality: "application"\`): Notepad's "save the changes?" box over
Notepad's own window, which is blocked (a press there beeps and brings
the box back), while Paint and the taskbar stay usable: the play opens
the Start menu over it.`,...R.parameters?.docs?.description}}};F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  render: () => <WithActions actions={[{
    type: "ClassicyAppFinderOpenShellFolder",
    folder: "myComputer"
  }, {
    type: "ClassicyAppFinderOpenShellFolder",
    folder: "controlPanel"
  }]} />,
  play: async ({
    canvasElement
  }) => {
    const doc = canvasElement.ownerDocument;
    await untilSelector(doc, "[id$='finder_control_panel']");
  }
}`,...F.parameters?.docs?.source},description:{story:"My Computer and its Control Panel (Windows 98 SE's shell folders, the\npackage's `desktopIcons.startupDisk`): the drives and Control Panel in\nMy Computer, Start \u25B8 Settings \u25B8 Control Panel's entries in Control Panel,\nopened as the startup disk's icon and My Computer's Control Panel open\nthem (`ClassicyAppFinderOpenShellFolder`).",...F.parameters?.docs?.description}}};const xe=["Taskbar","StartMenu","TrayMenu","TrayVolumeMenu","TraySoundPanel","WindowMenuBarHelp","MaximizedWindow","SystemMenu","MessageBoxInformation","MessageBoxWarning","MessageBoxCritical","Windows95Scheme","RainyDayScheme","TaskbarMenu","QuickLaunch","TaskBandPaging","ShutDown","Run","StartMenuDocuments","StartMenuLogOff","LogOff","FlashingTaskButton","StartButtonTooltip","CaptionButtonTooltip","TaskbarProperties","DockedLeft","DockedTop","AutoHide","SmallStartMenuIcons","MultiRowTaskbar","ApplicationModalDialog","MyComputerAndControlPanel"];export{R as ApplicationModalDialog,_ as AutoHide,j as CaptionButtonTooltip,O as DockedLeft,P as DockedTop,I as FlashingTaskButton,N as LogOff,g as MaximizedWindow,T as MessageBoxCritical,b as MessageBoxInformation,D as MessageBoxWarning,z as MultiRowTaskbar,F as MyComputerAndControlPanel,x as QuickLaunch,d as RainyDayScheme,C as Run,A as ShutDown,B as SmallStartMenuIcons,M as StartButtonTooltip,m as StartMenu,v as StartMenuDocuments,f as StartMenuLogOff,S as SystemMenu,W as TaskBandPaging,l as Taskbar,k as TaskbarMenu,E as TaskbarProperties,u as TrayMenu,w as TraySoundPanel,h as TrayVolumeMenu,y as WindowMenuBarHelp,c as Windows95Scheme,xe as __namedExportsOrder,ke as default};
