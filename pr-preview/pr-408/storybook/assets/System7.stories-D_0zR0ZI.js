import{j as e,C as a,x as n,d as i}from"./iframe-kCBbEI2y.js";import{S as d}from"./helpers-Bh89bYju.js";import{s as t,W as c}from"./system7-B95ODO40.js";import"./preload-helper-DSoylpxN.js";import"./index-eFsjgFnc.js";const w={title:"Appearance/System 7",parameters:{...t,docs:{...t.docs,description:{component:`The System 7 package at a glance: one window, with a button and a checkbox,
under each of the package's two themes. System 7 is black and white. System
7 Color adds the window colors and the color icons.

The pages beside this one take the look a part at a time: windows, dialogs,
menus, scroll bars, controls, icons and the desktop.`}}}};function r(){return e.jsx(d,{id:"storybook.app",name:"Storybook",children:e.jsx(a,{id:"system7",appId:"storybook.app",title:"Untitled",initialSize:[360,220],initialPosition:[80,60],children:e.jsxs("div",{style:{padding:"1em"},children:[e.jsx("p",{children:"A System 7 document window."}),e.jsx(n,{id:"system7-checkbox",label:"Show Balloons"}),e.jsx(i,{isDefault:!0,children:"OK"})]})})})}const s={render:()=>e.jsx(r,{})},o={render:()=>e.jsx(c,{id:"system7-color",children:e.jsx(r,{})})};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  render: () => <System7Window />
}`,...s.parameters?.docs?.source},description:{story:`The black-and-white "System 7" theme, the package's defaults.`,...s.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  render: () => <WithTheme id="system7-color">
            <System7Window />
        </WithTheme>
}`,...o.parameters?.docs?.source},description:{story:'The "System 7 Color" theme: the Standard lavender window colors.',...o.parameters?.docs?.description}}};const u=["BlackAndWhite","Color"];export{s as BlackAndWhite,o as Color,u as __namedExportsOrder,w as default};
