import{o as l,j as o,r as s,C as p,U as d}from"./iframe-BkMO3oBY.js";import{d as u,S as m}from"./helpers-DxCIwHwX.js";import{C as k}from"./ClassicyContextualMenuTarget-3PLx5VBu.js";import"./preload-helper-C3UA-Or5.js";const{fn:e}=__STORYBOOK_MODULE_TEST__,b={title:"Desktop/UI Scale",component:l,parameters:u},n=()=>{const r=s.useMemo(()=>[{id:"storybook.app_file",title:"File",menuChildren:[{id:"storybook.app_new",title:"New",onClickFunc:e()},{id:"storybook.app_open",title:"Open\u2026",onClickFunc:e()},{id:"storybook.app_recent",title:"Open Recent",menuChildren:[{id:"storybook.app_r1",title:"Report.txt",onClickFunc:e()},{id:"storybook.app_r2",title:"Notes.txt",onClickFunc:e()}]},{id:"storybook.app_close",title:"Close",onClickFunc:e()}]},{id:"storybook.app_edit",title:"Edit",menuChildren:[{id:"storybook.app_cut",title:"Cut",onClickFunc:e()},{id:"storybook.app_copy",title:"Copy",onClickFunc:e()}]}],[]),c=s.useMemo(()=>[{value:"geneva",label:"Geneva"},{value:"chicago",label:"Chicago"},{value:"monaco",label:"Monaco"},{value:"charcoal",label:"Charcoal"}],[]),i=s.useMemo(()=>[{id:"ctx-open",title:"Open",onClickFunc:e()},{id:"ctx-copy",title:"Copy",onClickFunc:e()}],[]);return o.jsx(m,{id:"storybook.app",name:"Storybook",children:o.jsx(p,{id:"scaled",appId:"storybook.app",title:"Scaled",appMenu:r,initialSize:[360,220],initialPosition:[120,80],children:o.jsxs("div",{style:{padding:"calc(var(--window-padding-size) * 2)"},children:[o.jsx(k,{menuItems:i,children:o.jsx("p",{children:"Right-click me for a contextual menu."})}),o.jsx(d,{id:"scaled-popup",label:"Font:",labelPosition:"left",options:c,selected:"geneva",onChangeFunc:e()})]})})})},t={parameters:{classicy:{desktop:!0,controlStrip:!1,uiScale:1.5}},render:()=>o.jsx(n,{})},a={parameters:{classicy:{desktop:!0,controlStrip:!1,uiScale:2}},render:()=>o.jsx(n,{})};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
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
      uiScale: 2
    }
  },
  render: () => <ScaledScene />
}`,...a.parameters?.docs?.source},description:{story:"The desktop at 200%.",...a.parameters?.docs?.description}}};const _=["Scaled150","Scaled200"];export{t as Scaled150,a as Scaled200,_ as __namedExportsOrder,b as default};
