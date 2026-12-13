import{o as p,j as e,r as d,C as c,Z as l}from"./iframe-D4ZBtDSw.js";import{d as s,S as m,a as h}from"./helpers-HRBWGvdS.js";import{m as u}from"./mirrored-CG3giSMU.js";import"./preload-helper-D1xGrsru.js";const{fn:n}=__STORYBOOK_MODULE_TEST__,f={title:"Desktop/Desktop",component:p,parameters:{...s,docs:{...s.docs,description:{component:`The desktop: the surface every Classicy app is drawn on. Mount it once
inside \`ClassicyAppManagerProvider\`, with your apps as its children. Or
mount \`Classicy\`, which is the two in one tag.

It brings the whole shell with it: the menu bar or taskbar the package
draws, the desktop's icons, the Finder and the bundled apps.`}}}},a=()=>null,r={render:()=>e.jsx(a,{})},t={parameters:{classicy:{desktop:!0,controlStrip:!1}},render:()=>e.jsx(a,{})},k=()=>{const i=d.useMemo(()=>[{id:"storybook.app_file",title:"File",menuChildren:[{id:"storybook.app_new",title:"New",onClickFunc:n()},{id:"storybook.app_open",title:"Open\u2026",onClickFunc:n()}]}],[]);return e.jsxs(e.Fragment,{children:[e.jsx(m,{id:"storybook.app",name:"Storybook",children:e.jsx(c,{id:"mirrored",appId:"storybook.app",title:"Menus in the Window",appMenu:i,initialSize:[380,200],initialPosition:[240,80],children:e.jsx("p",{style:{padding:"1em"},children:"This window's File menu is in its own menu bar, under the title bar; there is no menu bar across the screen."})})}),e.jsx(l,{id:"storybook-notes.app",name:"Notes",icon:h})]})},o={parameters:u,render:()=>e.jsx(k,{})};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  render: () => <NoApps />
}`,...r.parameters?.docs?.source},description:{story:`The bare desktop with no apps of your own: menu bar, wallpaper, Trash, the
Finder's disk icon and the Control Strip. Right-click the empty desktop for
its menu, or drag on it to rubber-band select icons. (The Storybook
decorator supplies the \`ClassicyDesktop\`, with the startup screen off.)`,...r.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  parameters: {
    classicy: {
      desktop: true,
      controlStrip: false
    }
  },
  render: () => <NoApps />
}`,...t.parameters?.docs?.source},description:{story:"`controlStrip={false}` hides the Control Strip, and with it the desktop's\nSound control. (Set here through the decorator's\n`parameters.classicy.controlStrip`.)",...t.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  parameters: mirroredParameters,
  render: () => <MirroredDesktop />
}`,...o.parameters?.docs?.source},description:{story:'The desktop under the Storybook-only `mirrored` Appearance Package, whose\n`layout` moves the menus into each window (`menuBar.placement: "window"`)\nand lays desktop icons out from the top left (`desktop.iconGridOrigin`).\nThe screen bar is not drawn (it still dispatches keyboard equivalents); a\nwindow with an `appMenu` shows it in a bar under its title. The Apple,\nHelp and App Switcher menus, the clock and menu bar extensions have no\nplace in this arrangement.',...o.parameters?.docs?.description}}};const C=["Default","WithoutControlStrip","Mirrored"];export{r as Default,o as Mirrored,t as WithoutControlStrip,C as __namedExportsOrder,f as default};
