import{C as o,j as e,x as I,d as B,r as D}from"./iframe-D_1JG-jE.js";import{a as O,C as U}from"./ClassicyAppearanceProbe-DT-fd-Ph.js";import{d as T,S as i}from"./helpers--CB1OvEn.js";import{m as E}from"./mirrored-CfSYbPT9.js";import{C as H}from"./ClassicyPlacard-BEgkffYz.js";import"./preload-helper-lYVji2nR.js";const{fn:W}=__STORYBOOK_MODULE_TEST__,K={title:"Desktop/Window",component:o,parameters:{...T,docs:{...T.docs,description:{component:`A window: the frame an app shows its content in, with a title bar, the boxes
that close, zoom and collapse it, scroll bars and a size box. Use it for
every app window and dialog; a \`ClassicyApp\` holds one or more.

Each Appearance Package draws the frame and arranges its boxes in its own
way. Platinum has the close box at the left and the zoom and collapse boxes
at the right. Windows 98 has Minimize, Maximize and Close at the right.`}}}},n={render:()=>e.jsx(F,{})};function F(){return e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"default",appId:"storybook.app",title:"Untitled Document",initialSize:[440,300],initialPosition:[80,60],children:e.jsx("p",{style:{padding:"1em"},children:"A resizable, movable, collapsable Platinum window."})})})}const a={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"modal",appId:"storybook.app",title:"Alert",modal:!0,closable:!0,resizable:!1,initialSize:[320,140],initialPosition:["center","center"],children:e.jsx("p",{style:{padding:"1em"},children:"This is a modal dialog window."})})})},s={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"fixed",appId:"storybook.app",title:"Fixed Palette",resizable:!1,zoomable:!1,initialSize:[260,180],initialPosition:[120,90],children:e.jsx("p",{style:{padding:"1em"},children:"Not resizable, not zoomable."})})})},r={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"utility",appId:"storybook.app",title:"Tools",windowType:"utility",zoomable:!1,initialSize:[120,240],initialPosition:[140,90],children:e.jsx("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:2,padding:4},children:["\u25B2","\u25CF","\u25C6","\u25A0","\u2715","\uFF0B","\u25AC","A"].map(t=>e.jsx("div",{style:{display:"flex",alignItems:"center",justifyContent:"center",height:44,fontSize:22,border:"1px solid var(--color-system-05)",background:"var(--color-system-02)"},children:t},t))})})})},d={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"utility-side-title-bar",appId:"storybook.app",title:"Tools",windowType:"utility",titleBarSide:"left",initialSize:[180,100],minimumSize:[120,0],idealSize:[260,160],initialPosition:[140,90],children:e.jsxs("div",{style:{padding:"0.5em"},children:[e.jsx(I,{id:"side-show-grid",label:"Show Grid",checked:!0}),e.jsx(I,{id:"side-snap-to-grid",label:"Snap to Grid"}),e.jsx(B,{onClickFunc:W(),children:"Align"})]})})})},l={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"utility-always-on-top",appId:"storybook.app",title:"Tools",windowType:"utility",alwaysOnTop:!0,zoomable:!1,initialSize:[120,240],initialPosition:[140,90],children:e.jsx("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:2,padding:4},children:["\u25B2","\u25CF","\u25C6","\u25A0","\u2715","\uFF0B","\u25AC","A"].map(t=>e.jsx("div",{style:{display:"flex",alignItems:"center",justifyContent:"center",height:44,fontSize:22,border:"1px solid var(--color-system-05)",background:"var(--color-system-02)"},children:t},t))})})})},p={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"list-header",appId:"storybook.app",title:"Documents",headerVariant:"list",initialSize:[420,260],initialPosition:[90,70],header:e.jsxs("div",{style:{display:"flex",gap:"2em",padding:"0 1em"},children:[e.jsx("span",{children:"Name"}),e.jsx("span",{children:"Date Modified"}),e.jsx("span",{children:"Size"})]}),children:e.jsx("p",{style:{padding:"1em"},children:"List-view column header (no bottom line)."})})})},c={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"modeless",appId:"storybook.app",title:"Find",contentFrame:!0,resizable:!1,scrollable:!1,initialSize:[320,160],initialPosition:[120,90],children:e.jsx("p",{style:{padding:"1em"},children:"A modeless dialog with a 2px content-region frame."})})})},m={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"movable-modal",appId:"storybook.app",title:"Save Changes",modal:!0,closable:!0,resizable:!1,initialSize:[340,150],initialPosition:["center","center"],children:e.jsx("p",{style:{padding:"1em"},children:"Movable modal: drag the title bar, Escape to dismiss, outside-click beeps."})})})},h={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"fixed-modal",appId:"storybook.app",title:"Error",modal:!0,type:"error",closable:!0,resizable:!1,initialSize:[320,140],initialPosition:["center","center"],children:e.jsx("p",{style:{padding:"1em"},children:"A fixed, non-movable modal alert."})})})},y={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"fixed-dialog",appId:"storybook.app",title:"Page Setup",modal:!0,movable:!1,closable:!1,collapsable:!1,hideIcon:!0,resizable:!1,initialSize:[320,140],initialPosition:["center","center"],children:e.jsx("p",{style:{padding:"1em"},children:"A fixed modal dialog: no drag, no beep, no red frame."})})})},b={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"hzoom",appId:"storybook.app",title:"Wide Zoom",zoomMode:"horizontal",initialSize:[320,220],initialPosition:[100,90],children:e.jsx("p",{style:{padding:"1em"},children:"Click the zoom box: this window grows horizontally only."})})})},w={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"vzoom",appId:"storybook.app",title:"Tall Zoom",zoomMode:"vertical",initialSize:[320,220],initialPosition:[100,90],children:e.jsx("p",{style:{padding:"1em"},children:"Click the zoom box: this window grows vertically only."})})})},u={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"placard",appId:"storybook.app",title:"Untitled Document",initialSize:[440,300],initialPosition:[80,60],placard:e.jsx(H,{menuItems:[{id:"50",title:"50%"},{id:"100",title:"100%"},{id:"200",title:"200%"},{id:"fit",title:"Fit in Window"}],onSelect:t=>console.log("magnification:",t),children:"100%"}),children:e.jsx("p",{style:{padding:"1em"},children:"A Platinum window with a magnification placard pinned to the bottom-left, left of the horizontal scroll bar."})})})},g={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"scrollfits",appId:"storybook.app",title:"Fits",initialSize:[320,200],initialPosition:[80,60],children:e.jsx("div",{style:{padding:"1em"},children:"Short content \u2014 no scroll bars until the window is made smaller than this text."})})})},S={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"scrollv",appId:"storybook.app",title:"Vertical Scroll",initialSize:[260,220],initialPosition:[80,60],children:e.jsx("div",{style:{width:180,height:900,padding:"1em"},children:"Tall content \u2014 vertical scroll bar only."})})})},k={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"scrollb",appId:"storybook.app",title:"Both Scroll",initialSize:[320,240],initialPosition:[80,60],children:e.jsx("div",{style:{width:900,height:900,padding:"1em"},children:"Large content \u2014 both scroll bars and the grow-box corner."})})})},x={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"ideal-zoom",appId:"storybook.app",title:"Ideal Size",initialSize:[260,160],minimumSize:[200,0],idealSize:[520,320],initialPosition:[80,60],children:e.jsx("p",{style:{padding:"1em"},children:"Click the zoom box: the window zooms to its 520 \xD7 320 ideal size, then back to this one."})})})},f={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"fill-zoom",appId:"storybook.app",title:"Fill",initialSize:[260,160],idealSize:["100%","100%"],initialPosition:[80,60],children:e.jsx("p",{style:{padding:"1em"},children:"Click the zoom box: the window fills the desktop, three pixels in."})})})},z={render:()=>e.jsxs(i,{id:"storybook.app",name:"Storybook",children:[e.jsx(o,{id:"band-fixed",appId:"storybook.app",title:"Fixed Size",initialSize:[240,2e3],initialPosition:[20,"top"],children:e.jsx("p",{style:{padding:"1em"},children:"A fixed size taller than the desktop."})}),e.jsx(o,{id:"band-auto",appId:"storybook.app",title:"Sized by Its Contents",initialSize:[240,0],initialPosition:[300,"top"],children:e.jsx("div",{style:{height:2e3,padding:"1em"},children:"Contents taller than the desktop."})})]})},C={render:()=>e.jsxs(i,{id:"storybook.app",name:"Storybook",children:[e.jsx(o,{id:"below-fixed",appId:"storybook.app",title:"Fixed Size",initialSize:[200,2e3],initialPosition:[20,50],children:e.jsx("p",{style:{padding:"1em"},children:"A fixed size taller than the desktop."})}),e.jsx(o,{id:"below-auto",appId:"storybook.app",title:"Sized by Its Contents",initialSize:[200,0],initialPosition:[240,50],children:e.jsx("div",{style:{height:2e3,padding:"1em"},children:"Contents taller than the desktop."})}),e.jsx(o,{id:"below-wide",appId:"storybook.app",title:"Wider Than the Room",initialSize:[480,0],initialPosition:[300,50],children:e.jsx("div",{style:{height:120,padding:"1em"},children:"Wider than the room right of where it opens."})})]})},v={render:()=>e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"context-menu",appId:"storybook.app",title:"Right-Click Me",initialSize:[360,200],initialPosition:[80,60],contextMenu:[{id:"get-info",title:"Get Info",onClickFunc:W()},{id:"spacer"},{id:"close-window",title:"Close Window",onClickFunc:W()}],children:e.jsx("p",{style:{padding:"1em"},children:"Right-click inside this window for its contextual menu."})})})},V=()=>{const t=D.useRef(!1);return e.jsx(i,{id:"storybook.app",name:"Storybook",children:e.jsx(o,{id:"close-veto",appId:"storybook.app",title:"Unsaved Changes",initialSize:[360,160],initialPosition:[80,60],onBeforeClose:()=>t.current,children:e.jsx("div",{style:{padding:"1em"},children:e.jsx(I,{id:"allow-close",label:"Allow this window to close",onClickFunc:M=>{t.current=M}})})})})},A={render:()=>e.jsx(V,{})},j={render:()=>e.jsx(U,{children:e.jsx(F,{})}),parameters:O("600px")},P={...n,parameters:E};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  render: () => <DefaultWindowStory />
}`,...n.parameters?.docs?.source},description:{story:`A standard document window: close box on the left, zoom and collapse boxes on
the right, a draggable frame and a grow box. Drag, resize, collapse and zoom
it to hear the window sounds; its geometry lives in the window manager store.`,...n.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="modal" appId="storybook.app" title="Alert" modal={true} closable={true} resizable={false} initialSize={[320, 140]} initialPosition={["center", "center"]}>
                <p style={{
        padding: "1em"
      }}>This is a modal dialog window.</p>
            </ClassicyWindow>
        </StoryApp>
}`,...a.parameters?.docs?.source},description:{story:"The minimal modal dialog: `modal` portals the window above an input-blocking\nscrim, traps Tab focus and drops the zoom box. Escape or Command-period\ncloses it because it is `closable`.",...a.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="fixed" appId="storybook.app" title="Fixed Palette" resizable={false} zoomable={false} initialSize={[260, 180]} initialPosition={[120, 90]}>
                <p style={{
        padding: "1em"
      }}>Not resizable, not zoomable.</p>
            </ClassicyWindow>
        </StoryApp>
}`,...s.parameters?.docs?.source},description:{story:"`resizable={false}` and `zoomable={false}` remove the grow box and zoom box,\nfor windows whose layout has one right size. A non-resizable window always\nopens at `initialSize`, ignoring any persisted size.",...s.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="utility" appId="storybook.app" title="Tools" windowType="utility" zoomable={false} initialSize={[120, 240]} initialPosition={[140, 90]}>
                <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 2,
        padding: 4
      }}>
                    {["\u25B2", "\u25CF", "\u25C6", "\u25A0", "\u2715", "\uFF0B", "\u25AC", "A"].map(glyph => <div key={glyph} style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: 44,
          fontSize: 22,
          border: "1px solid var(--color-system-05)",
          background: "var(--color-system-02)"
        }}>
                            {glyph}
                        </div>)}
                </div>
            </ClassicyWindow>
        </StoryApp>
}`,...r.parameters?.docs?.source},description:{story:`A utility window, as a tool palette is (#205). \`windowType="utility"\` swaps
the document title bar for a tool palette's drag region: under Platinum,
crosshatch where a document's bar has pinstripes. The narrow frame on every
side is a drag handle too.`,...r.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="utility-side-title-bar" appId="storybook.app" title="Tools" windowType="utility" titleBarSide="left" initialSize={[180, 100]} minimumSize={[120, 0]} idealSize={[260, 160]} initialPosition={[140, 90]}>
                <div style={{
        padding: "0.5em"
      }}>
                    <ClassicyCheckbox id="side-show-grid" label="Show Grid" checked />
                    <ClassicyCheckbox id="side-snap-to-grid" label="Snap to Grid" />
                    <ClassicyButton onClickFunc={fn()}>Align</ClassicyButton>
                </div>
            </ClassicyWindow>
        </StoryApp>
}`,...d.parameters?.docs?.source},description:{story:`A utility window with its title bar down its left side:
\`titleBarSide="left"\`. The close box is at the top of the bar, the zoom and
collapse boxes at its bottom, and the drag region between them has no title
text. Collapse it: it keeps its height and gives up its width.

Under a package whose layout has no \`window.sideTitleBar\`, the same window
draws its bar on top.`,...d.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="utility-always-on-top" appId="storybook.app" title="Tools" windowType="utility" alwaysOnTop zoomable={false} initialSize={[120, 240]} initialPosition={[140, 90]}>
                <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 2,
        padding: 4
      }}>
                    {["\u25B2", "\u25CF", "\u25C6", "\u25A0", "\u2715", "\uFF0B", "\u25AC", "A"].map(glyph => <div key={glyph} style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: 44,
          fontSize: 22,
          border: "1px solid var(--color-system-05)",
          background: "var(--color-system-02)"
        }}>
                            {glyph}
                        </div>)}
                </div>
            </ClassicyWindow>
        </StoryApp>
}`,...l.parameters?.docs?.source},description:{story:`A utility palette with \`alwaysOnTop\`. Unlike the plain Utility story, this
palette stays in the floating band (z-index 350) even when its owning app is
backgrounded. It floats above other apps' windows, but still below error
modals.`,...l.parameters?.docs?.description}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="list-header" appId="storybook.app" title="Documents" headerVariant="list" initialSize={[420, 260]} initialPosition={[90, 70]} header={<div style={{
      display: "flex",
      gap: "2em",
      padding: "0 1em"
    }}>
                        <span>Name</span>
                        <span>Date Modified</span>
                        <span>Size</span>
                    </div>}>
                <p style={{
        padding: "1em"
      }}>
                    List-view column header (no bottom line).
                </p>
            </ClassicyWindow>
        </StoryApp>
}`,...p.parameters?.docs?.source},description:{story:'A list view\'s header (#183). `headerVariant="list"` removes the beveled\nbottom separator, so the header reads as a strip of column headings.',...p.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="modeless" appId="storybook.app" title="Find" contentFrame={true} resizable={false} scrollable={false} initialSize={[320, 160]} initialPosition={[120, 90]}>
                <p style={{
        padding: "1em"
      }}>
                    A modeless dialog with a 2px content-region frame.
                </p>
            </ClassicyWindow>
        </StoryApp>
}`,...c.parameters?.docs?.source},description:{story:"A modeless dialog (#203, #202). `contentFrame` draws a 2px active/inactive\nframe around the window body. Modeless dialogs coexist with other windows,\nso this is a plain (non-modal) window with the framed body.",...c.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="movable-modal" appId="storybook.app" title="Save Changes" modal={true} closable={true} resizable={false} initialSize={[340, 150]} initialPosition={["center", "center"]}>
                <p style={{
        padding: "1em"
      }}>
                    Movable modal: drag the title bar, Escape to dismiss, outside-click
                    beeps.
                </p>
            </ClassicyWindow>
        </StoryApp>
}`,...m.parameters?.docs?.source},description:{story:'A movable modal dialog (#194). `modal` without `type="error"` stays\ndraggable and (per HIG) shows no zoom box. It traps Tab focus, renders an\ninput-blocking scrim (clicking outside beeps), and dismisses on Escape /\nCommand-period.',...m.parameters?.docs?.description}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="fixed-modal" appId="storybook.app" title="Error" modal={true} type="error" closable={true} resizable={false} initialSize={[320, 140]} initialPosition={["center", "center"]}>
                <p style={{
        padding: "1em"
      }}>A fixed, non-movable modal alert.</p>
            </ClassicyWindow>
        </StoryApp>
}`,...h.parameters?.docs?.source},description:{story:'A fixed (non-movable) modal alert (#197). `modal` with `type="error"` cannot\nbe dragged and shows the red error frame; the scrim blocks and beeps on\noutside clicks.',...h.parameters?.docs?.description}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="fixed-dialog" appId="storybook.app" title="Page Setup" modal={true} movable={false} closable={false} collapsable={false} hideIcon={true} resizable={false} initialSize={[320, 140]} initialPosition={["center", "center"]}>
                <p style={{
        padding: "1em"
      }}>
                    A fixed modal dialog: no drag, no beep, no red frame.
                </p>
            </ClassicyWindow>
        </StoryApp>
}`,...y.parameters?.docs?.source},description:{story:`A fixed modal dialog that is not an alert (HIGOS8 p.60's non-movable modal
dialog box; System 7's Standard File, Print, Page Setup). \`modal\` +
\`movable={false}\` cannot be dragged, does not beep when it opens, has no red
frame and stacks with the other dialogs.

Both packages draw it with no title bar (figure 3-3): Platinum shows its
items on one placard-like face inside the window frame. With no title bar
there is no close or collapse box or icon to show, so the story turns them
off (Escape then beeps).`,...y.parameters?.docs?.description}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="hzoom" appId="storybook.app" title="Wide Zoom" zoomMode="horizontal" initialSize={[320, 220]} initialPosition={[100, 90]}>
                <p style={{
        padding: "1em"
      }}>
                    Click the zoom box: this window grows horizontally only.
                </p>
            </ClassicyWindow>
        </StoryApp>
}`,...b.parameters?.docs?.source},description:{story:"Zoom modes (#208). `zoomMode` controls whether the zoom box grows both axes\n(`full`), only the width (`horizontal`), or only the height (`vertical`).\nThe user's pre-zoom rect is remembered and restored on un-zoom; click the\nzoom box again to return to it.\n\nUnder Platinum this window's zoom box shows one line down it; the other\npackages draw one zoom box, whatever the direction.",...b.parameters?.docs?.description}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="vzoom" appId="storybook.app" title="Tall Zoom" zoomMode="vertical" initialSize={[320, 220]} initialPosition={[100, 90]}>
                <p style={{
        padding: "1em"
      }}>
                    Click the zoom box: this window grows vertically only.
                </p>
            </ClassicyWindow>
        </StoryApp>
}`,...w.parameters?.docs?.source},description:{story:`A window that zooms only in height (\`zoomMode="vertical"\`). Click the zoom
box again to return to the size it had.

Under Platinum this window's zoom box shows one line across it; the other
packages draw one zoom box, whatever the direction.`,...w.parameters?.docs?.description}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="placard" appId="storybook.app" title="Untitled Document" initialSize={[440, 300]} initialPosition={[80, 60]} placard={<ClassicyPlacard menuItems={[{
      id: "50",
      title: "50%"
    }, {
      id: "100",
      title: "100%"
    }, {
      id: "200",
      title: "200%"
    }, {
      id: "fit",
      title: "Fit in Window"
    }]} onSelect={id => console.log("magnification:", id)}>
                        100%
                    </ClassicyPlacard>}>
                <p style={{
        padding: "1em"
      }}>
                    A Platinum window with a magnification placard pinned to the
                    bottom-left, left of the horizontal scroll bar.
                </p>
            </ClassicyWindow>
        </StoryApp>
}`,...u.parameters?.docs?.source},description:{story:"A window with a placard in the bottom-left status region, to the left of the\nhorizontal scroll bar (#196). Here the placard is a magnification pop-up (a\n`menuItems` placard), as commonly seen in Mac OS 8 document windows.",...u.parameters?.docs?.description}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="scrollfits" appId="storybook.app" title="Fits" initialSize={[320, 200]} initialPosition={[80, 60]}>
                <div style={{
        padding: "1em"
      }}>
                    Short content \u2014 no scroll bars until the window is made smaller than
                    this text.
                </div>
            </ClassicyWindow>
        </StoryApp>
}`,...g.parameters?.docs?.source},description:{story:`Content that fits: a scrollable window draws no scroll bars until something
overflows, and the grow box sits over the content's corner. Resize it
smaller than the text to watch both bars appear.`,...g.parameters?.docs?.description}}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="scrollv" appId="storybook.app" title="Vertical Scroll" initialSize={[260, 220]} initialPosition={[80, 60]}>
                <div style={{
        width: 180,
        height: 900,
        padding: "1em"
      }}>
                    Tall content \u2014 vertical scroll bar only.
                </div>
            </ClassicyWindow>
        </StoryApp>
}`,...S.parameters?.docs?.source},description:{story:`Vertical-only scroll in a resizable window: the vertical scroll bar runs the
full height and its bottom arrow sits next to the grow box. Used to verify the
Smart Scrolling end-arrow clears the resizer.`,...S.parameters?.docs?.description}}};k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="scrollb" appId="storybook.app" title="Both Scroll" initialSize={[320, 240]} initialPosition={[80, 60]}>
                <div style={{
        width: 900,
        height: 900,
        padding: "1em"
      }}>
                    Large content \u2014 both scroll bars and the grow-box corner.
                </div>
            </ClassicyWindow>
        </StoryApp>
}`,...k.parameters?.docs?.source},description:{story:"Both-axes scroll in a resizable window (vertical + horizontal + corner).",...k.parameters?.docs?.description}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="ideal-zoom" appId="storybook.app" title="Ideal Size" initialSize={[260, 160]} minimumSize={[200, 0]} idealSize={[520, 320]} initialPosition={[80, 60]}>
                <p style={{
        padding: "1em"
      }}>
                    Click the zoom box: the window zooms to its 520 \xD7 320 ideal size, then
                    back to this one.
                </p>
            </ClassicyWindow>
        </StoryApp>
}`,...x.parameters?.docs?.source},description:{story:`A full zoom to the window's "standard state" (#208, HIGOS8 p.104).
\`idealSize\` is a content-box size, like \`initialSize\`. The zoom box toggles
between it (clamped to the desktop) and the user's own size, rather than
maximizing to fill the screen.`,...x.parameters?.docs?.description}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="fill-zoom" appId="storybook.app" title="Fill" initialSize={[260, 160]} idealSize={["100%", "100%"]} initialPosition={[80, 60]}>
                <p style={{
        padding: "1em"
      }}>
                    Click the zoom box: the window fills the desktop, three pixels in.
                </p>
            </ClassicyWindow>
        </StoryApp>
}`,...f.parameters?.docs?.source},description:{story:`The screen-filling standard state: \`idealSize={["100%", "100%"]}\` is the
whole room a zoom fills (the desktop under its menu bar, three pixels in,
the window's frame and shadow counted), for a window whose contents fill
it, as SimpleText's text editor does (Mac OS 8.5's SimpleText zooms to
fill the screen). \`bin/check-window-caps.ts\` zooms it.`,...f.parameters?.docs?.description}}};z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="band-fixed" appId="storybook.app" title="Fixed Size" initialSize={[240, 2000]} initialPosition={[20, "top"]}>
                <p style={{
        padding: "1em"
      }}>A fixed size taller than the desktop.</p>
            </ClassicyWindow>
            <ClassicyWindow id="band-auto" appId="storybook.app" title="Sized by Its Contents" initialSize={[240, 0]} initialPosition={[300, "top"]}>
                <div style={{
        height: 2000,
        padding: "1em"
      }}>
                    Contents taller than the desktop.
                </div>
            </ClassicyWindow>
        </StoryApp>
}`,...z.parameters?.docs?.source},description:{story:`Two windows opened at the menu bar's band, taller than the desktop: one of
a fixed size, as About This Computer is, and one sized by its contents.
Their caps keep each frame, shadow and grow box inside the desktop, three
pixels from its bottom, however short the desktop.
\`bin/check-window-caps.ts\` measures them.`,...z.parameters?.docs?.description}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="below-fixed" appId="storybook.app" title="Fixed Size" initialSize={[200, 2000]} initialPosition={[20, 50]}>
                <p style={{
        padding: "1em"
      }}>A fixed size taller than the desktop.</p>
            </ClassicyWindow>
            <ClassicyWindow id="below-auto" appId="storybook.app" title="Sized by Its Contents" initialSize={[200, 0]} initialPosition={[240, 50]}>
                <div style={{
        height: 2000,
        padding: "1em"
      }}>
                    Contents taller than the desktop.
                </div>
            </ClassicyWindow>
            <ClassicyWindow id="below-wide" appId="storybook.app" title="Wider Than the Room" initialSize={[480, 0]} initialPosition={[300, 50]}>
                <div style={{
        height: 120,
        padding: "1em"
      }}>
                    Wider than the room right of where it opens.
                </div>
            </ClassicyWindow>
        </StoryApp>
}`,...C.parameters?.docs?.source},description:{story:`Windows opened below the menu bar's band (at 50 px down), each larger than a
small desktop's room there:

- one of a fixed size taller than the desktop;
- one sized by contents taller than the desktop;
- one wider than the room right of where it opens (the Appearance control
  panel's place and width).

Each frame, shadow and grow box is kept on the desktop, three pixels from
its right and bottom. The place is moved in as far as the room allows, and
what still does not fit is drawn at the room left from the window's place.
\`bin/check-window-caps.ts\` measures them.`,...C.parameters?.docs?.description}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="context-menu" appId="storybook.app" title="Right-Click Me" initialSize={[360, 200]} initialPosition={[80, 60]} contextMenu={[{
      id: "get-info",
      title: "Get Info",
      onClickFunc: fn()
    }, {
      id: "spacer"
    }, {
      id: "close-window",
      title: "Close Window",
      onClickFunc: fn()
    }]}>
                <p style={{
        padding: "1em"
      }}>
                    Right-click inside this window for its contextual menu.
                </p>
            </ClassicyWindow>
        </StoryApp>
}`,...v.parameters?.docs?.source},description:{story:"A window-level `contextMenu`. Right-clicking anywhere in the window focuses\nit and opens this menu, with the HIG's Help item placed first. A\n`ClassicyContextualMenuTarget` inside the window would win over it, and the\napp's `contextMenu` is the fallback when a window has none.",...v.parameters?.docs?.description}}};A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  render: () => <CloseVetoWindow />
}`,...A.parameters?.docs?.source},description:{story:"`onBeforeClose` vetoes a close (#236). The close box does nothing until the\ncheckbox is ticked, because the hook returns `false`; a vetoed close plays\nno sound and dispatches nothing. Return a promise to ask the user first.",...A.parameters?.docs?.description}}};j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  render: () => <ClassicyAppearanceProbe>
            <DefaultWindowStory />
        </ClassicyAppearanceProbe>,
  parameters: appearanceHooksParameters("600px")
}`,...j.parameters?.docs?.source},description:{story:`The Appearance Package hook surface, under the Storybook probe package:
every root \`decorate()\` reaches is outlined (green while pressed), and every
event the component emits is logged in the Actions panel.

It renders a fixed tree and takes no args.`,...j.parameters?.docs?.description}}};P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  ...Default,
  parameters: mirroredParameters
}`,...P.parameters?.docs?.source},description:{story:"`Default` under the Storybook-only `mirrored` Appearance Package, which\nrearranges the window by CSS `order` and its `layout` alone: the close box\nat the right, zoom and collapse at the left, the title's stripes hidden and\nthe grow box (`window.growBoxCorner: \"bottom-left\"`) in the lower-left\ncorner, its edges drawn on its content side. Dragging the grip resizes from\nthat corner, keeping the top-right corner fixed. The grip art itself is\nPlatinum's, not mirrored.",...P.parameters?.docs?.description}}};const Y=["Default","Modal","FixedSize","Utility","UtilitySideTitleBar","UtilityAlwaysOnTop","ListHeader","ModelessDialog","MovableModal","FixedModal","FixedDialog","HorizontalZoom","VerticalZoom","WithPlacard","ScrollFits","ScrollVertical","ScrollBoth","IdealSizeZoom","FillZoom","OpenedAtTheBand","OpenedBelowTheBand","WithContextMenu","CloseVeto","AppearanceHooks","Mirrored"];export{j as AppearanceHooks,A as CloseVeto,n as Default,f as FillZoom,y as FixedDialog,h as FixedModal,s as FixedSize,b as HorizontalZoom,x as IdealSizeZoom,p as ListHeader,P as Mirrored,a as Modal,c as ModelessDialog,m as MovableModal,z as OpenedAtTheBand,C as OpenedBelowTheBand,k as ScrollBoth,g as ScrollFits,S as ScrollVertical,r as Utility,l as UtilityAlwaysOnTop,d as UtilitySideTitleBar,w as VerticalZoom,v as WithContextMenu,u as WithPlacard,Y as __namedExportsOrder,K as default};
