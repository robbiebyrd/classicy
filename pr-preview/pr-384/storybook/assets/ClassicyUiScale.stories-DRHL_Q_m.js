import{o as p,j as o,r,C as d,U as u}from"./iframe-BiXIn6Ns.js";import{d as m,S as k}from"./helpers-D_feQCiA.js";import{C as S}from"./ClassicyContextualMenuTarget-p0UacTgZ.js";import"./preload-helper-C3UA-Or5.js";const{fn:e}=__STORYBOOK_MODULE_TEST__,b={title:"Desktop/UI Scale",component:p,parameters:m},n=()=>{const c=r.useMemo(()=>[{id:"storybook.app_file",title:"File",menuChildren:[{id:"storybook.app_new",title:"New",onClickFunc:e()},{id:"storybook.app_open",title:"Open\u2026",onClickFunc:e()},{id:"storybook.app_recent",title:"Open Recent",menuChildren:[{id:"storybook.app_r1",title:"Report.txt",onClickFunc:e()},{id:"storybook.app_r2",title:"Notes.txt",onClickFunc:e()}]},{id:"storybook.app_close",title:"Close",onClickFunc:e()}]},{id:"storybook.app_edit",title:"Edit",menuChildren:[{id:"storybook.app_cut",title:"Cut",onClickFunc:e()},{id:"storybook.app_copy",title:"Copy",onClickFunc:e()}]}],[]),i=r.useMemo(()=>[{value:"geneva",label:"Geneva"},{value:"chicago",label:"Chicago"},{value:"monaco",label:"Monaco"},{value:"charcoal",label:"Charcoal"}],[]),l=r.useMemo(()=>[{id:"ctx-open",title:"Open",onClickFunc:e()},{id:"ctx-copy",title:"Copy",onClickFunc:e()}],[]);return o.jsx(k,{id:"storybook.app",name:"Storybook",children:o.jsx(d,{id:"scaled",appId:"storybook.app",title:"Scaled",appMenu:c,initialSize:[360,220],initialPosition:[120,80],children:o.jsxs("div",{style:{padding:"calc(var(--window-padding-size) * 2)"},children:[o.jsx(S,{menuItems:l,children:o.jsx("p",{children:"Right-click me for a contextual menu."})}),o.jsx(u,{id:"scaled-popup",label:"Font:",labelPosition:"left",options:i,selected:"geneva",onChangeFunc:e()})]})})})},t={parameters:{classicy:{desktop:!0,controlStrip:!1,uiScale:1.5}},render:()=>o.jsx(n,{})},a={parameters:{classicy:{desktop:!0,controlStrip:!1,uiScale:2}},render:()=>o.jsx(n,{})},s={parameters:{classicy:{desktop:!0,controlStrip:!1,uiScale:2,appearancePackage:"windows98"}},render:()=>o.jsx(n,{})};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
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
}`,...a.parameters?.docs?.source},description:{story:"The desktop at 200%.",...a.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  parameters: {
    classicy: {
      desktop: true,
      controlStrip: false,
      uiScale: 2,
      appearancePackage: "windows98"
    }
  },
  render: () => <ScaledScene />
}`,...s.parameters?.docs?.source},description:{story:`The desktop at 200% under Windows 98, whose windows size from their frame
edges (a sizing border) rather than a grow box, so the browser checks can
exercise edge resizing at a scale.`,...s.parameters?.docs?.description}}};const g=["Scaled150","Scaled200","Scaled200Windows98"];export{t as Scaled150,a as Scaled200,s as Scaled200Windows98,g as __namedExportsOrder,b as default};
