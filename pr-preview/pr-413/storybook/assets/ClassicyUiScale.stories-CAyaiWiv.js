import{o as l,j as o,r as s,C as d,U as u}from"./iframe-fHVVhFGk.js";import{d as n,S as m}from"./helpers-CoUQa8CP.js";import{C as k}from"./ClassicyContextualMenuTarget-DLgWZG4g.js";import"./preload-helper-CPFsBEwK.js";const{fn:e}=__STORYBOOK_MODULE_TEST__,b={title:"Desktop/UI Scale",component:l,parameters:{...n,docs:{...n.docs,description:{component:`The desktop with the whole interface drawn larger. The person chooses the
scale, from 100% to 150%, with the Interface scale pop-up in the Appearance
control panel, and everything grows together.`}}}},r=()=>{const c=s.useMemo(()=>[{id:"storybook.app_file",title:"File",menuChildren:[{id:"storybook.app_new",title:"New",onClickFunc:e()},{id:"storybook.app_open",title:"Open\u2026",onClickFunc:e()},{id:"storybook.app_recent",title:"Open Recent",menuChildren:[{id:"storybook.app_r1",title:"Report.txt",onClickFunc:e()},{id:"storybook.app_r2",title:"Notes.txt",onClickFunc:e()}]},{id:"storybook.app_close",title:"Close",onClickFunc:e()}]},{id:"storybook.app_edit",title:"Edit",menuChildren:[{id:"storybook.app_cut",title:"Cut",onClickFunc:e()},{id:"storybook.app_copy",title:"Copy",onClickFunc:e()}]}],[]),i=s.useMemo(()=>[{value:"geneva",label:"Geneva"},{value:"chicago",label:"Chicago"},{value:"monaco",label:"Monaco"},{value:"charcoal",label:"Charcoal"}],[]),p=s.useMemo(()=>[{id:"ctx-open",title:"Open",onClickFunc:e()},{id:"ctx-copy",title:"Copy",onClickFunc:e()}],[]);return o.jsx(m,{id:"storybook.app",name:"Storybook",children:o.jsx(d,{id:"scaled",appId:"storybook.app",title:"Scaled",appMenu:c,initialSize:[360,220],initialPosition:[120,80],children:o.jsxs("div",{style:{padding:"calc(var(--window-padding-size) * 2)"},children:[o.jsx(k,{menuItems:p,children:o.jsx("p",{children:"Right-click me for a contextual menu."})}),o.jsx(u,{id:"scaled-popup",label:"Font:",labelPosition:"left",options:i,selected:"geneva",onChangeFunc:e()})]})})})},t={parameters:{classicy:{desktop:!0,controlStrip:!1,uiScale:1.5}},render:()=>o.jsx(r,{})},a={parameters:{classicy:{desktop:!0,controlStrip:!1,uiScale:1.5,appearancePackage:"windows98"}},render:()=>o.jsx(r,{})};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  parameters: {
    classicy: {
      desktop: true,
      controlStrip: false,
      uiScale: 1.5
    }
  },
  render: () => <ScaledScene />
}`,...t.parameters?.docs?.source},description:{story:"The desktop at 150%.",...t.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  parameters: {
    classicy: {
      desktop: true,
      controlStrip: false,
      uiScale: 1.5,
      appearancePackage: "windows98"
    }
  },
  render: () => <ScaledScene />
}`,...a.parameters?.docs?.source},description:{story:`The desktop at 150% under Windows 98, whose windows size from their frame
edges (a sizing border) rather than a grow box, so the browser checks can
exercise edge resizing at a scale.`,...a.parameters?.docs?.description}}};const g=["Scaled150","Scaled150Windows98"];export{t as Scaled150,a as Scaled150Windows98,g as __namedExportsOrder,b as default};
