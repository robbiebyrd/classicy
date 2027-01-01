import{C as s,j as o,w as r,r as c,u as w}from"./iframe-BQU2V6Lf.js";import{d,S as p}from"./helpers-e-vSa-nc.js";import"./preload-helper-lYVji2nR.js";const b={title:"Desktop/Pop-up Window",component:s,parameters:{...d,docs:{...d.docs,description:{component:`A pop-up window: a window docked to the desktop's bottom edge, with a tab in
place of its title bar (\`windowType="popup"\`). A click on the tab opens it
and a click again closes it to the tab, and it closes by itself when another
window comes forward. Use it for a window a person opens often and wants out
of the way.

An Appearance Package draws pop-up windows when its layout says
\`window.popup\`, as Platinum's does. Under a package that does not, the same
window is a document window.`}}}},l=r.system.drives.disk,h=({windowId:e})=>{const a=w();return c.useEffect(()=>{a({type:"ClassicyWindowCollapse",window:{id:e},app:{id:"storybook.app"}})},[a,e]),null},t={render:()=>o.jsx(p,{id:"storybook.app",name:"Storybook",children:o.jsx(s,{id:"popup",appId:"storybook.app",title:"Macintosh HD",icon:l,windowType:"popup",header:o.jsx("span",{children:"3 items, 1.2 GB available"}),initialSize:[406,240],initialPosition:[200,120],children:o.jsx("p",{style:{padding:"1em"},children:"Click the tab to close this window."})})})},n={render:()=>o.jsxs(p,{id:"storybook.app",name:"Storybook",children:[o.jsx(s,{id:"popup-closed",appId:"storybook.app",title:"Macintosh HD",icon:l,windowType:"popup",header:o.jsx("span",{children:"3 items, 1.2 GB available"}),initialSize:[406,240],initialPosition:[200,120],children:o.jsx("p",{style:{padding:"1em"},children:"Click the tab to close this window."})}),o.jsx(h,{windowId:"popup-closed"})]})},i={render:()=>o.jsx(m,{})};function m(){const[e,a]=c.useState(!0);return o.jsx(p,{id:"storybook.app",name:"Storybook",children:o.jsx(s,{id:"popup-free",appId:"storybook.app",title:"Applications",icon:r.system.folders.directory,windowType:e?"popup":"document",onPopupChange:a,header:o.jsx("span",{children:"5 items, 1.2 GB available"}),initialSize:[360,200],initialPosition:[200,90],children:o.jsx("p",{style:{padding:"1em"},children:e?"Drag the tab up to free this window.":"Drag the title bar to the bottom of the desktop to dock this window."})})})}t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="popup" appId="storybook.app" title="Macintosh HD" icon={DISK} windowType="popup" header={<span>3 items, 1.2 GB available</span>} initialSize={[406, 240]} initialPosition={[200, 120]}>
                <p style={{
        padding: "1em"
      }}>Click the tab to close this window.</p>
            </ClassicyWindow>
        </StoryApp>
}`,...t.parameters?.docs?.source},description:{story:`An open pop-up window, its tab on its top edge. Drag a handle in either top
corner to size it; drag the tab up or down to move its top.

Under Platinum it has a thin frame, no title bar and no boxes. Under a
package without \`window.popup\` it is a document window.`,...t.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="popup-closed" appId="storybook.app" title="Macintosh HD" icon={DISK} windowType="popup" header={<span>3 items, 1.2 GB available</span>} initialSize={[406, 240]} initialPosition={[200, 120]}>
                <p style={{
        padding: "1em"
      }}>Click the tab to close this window.</p>
            </ClassicyWindow>
            <StartClosed windowId="popup-closed" />
        </StoryApp>
}`,...n.parameters?.docs?.source},description:{story:`A closed pop-up window: its tab alone, on the desktop's bottom edge. Click
the tab to open the window, or drag it along the edge.

Under a package without \`window.popup\` it is a collapsed document window:
its title bar alone (System 7, for example) or, where the package's
\`window.collapse\` is \`"minimize"\`, no window at all but its button on the
taskbar (Windows 98, for example).`,...n.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  render: () => <FreeAndDockStory />
}`,...i.parameters?.docs?.source},description:{story:`A window a person can free and dock. Drag its tab up until the whole window
shows and it comes off the edge as a document window; drag that window's
title bar to the bottom of the desktop and it docks again, closed.

The app keeps the kind in its own state and changes it when the window asks
(\`onPopupChange\`). Under a package without \`window.popup\` it is a document
window that never docks.`,...i.parameters?.docs?.description}}};const g=["Open","Closed","FreeAndDock"];export{n as Closed,i as FreeAndDock,t as Open,g as __namedExportsOrder,b as default};
