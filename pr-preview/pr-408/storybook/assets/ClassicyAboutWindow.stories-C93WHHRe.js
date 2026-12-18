import{s as e,j as a}from"./iframe-CP9IBOE-.js";import{d as t,S as r,a as n}from"./helpers-CUL27uqh.js";import"./preload-helper-DSoylpxN.js";const{fn:s}=__STORYBOOK_MODULE_TEST__,d={title:"Desktop/AboutWindow",component:e,parameters:{...t,docs:{...t.docs,description:{component:`The standard About box: an app's icon, its name and a credit line above an
OK button. Use it for an app's About command, in place of a dialog built by
hand.`}}}},o={render:()=>a.jsx(r,{id:"storybook.app",name:"Storybook",children:a.jsx(e,{appId:"storybook.app",appName:"Storybook",appIcon:n,hideFunc:s()})})};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyAboutWindow appId="storybook.app" appName="Storybook" appIcon={SB_ICON} hideFunc={fn()} />
        </StoryApp>
}`,...o.parameters?.docs?.source},description:{story:"The About box for an open app. Press Return or Escape, or click OK, to call\n`hideFunc` (logged in the Actions panel); the story never unmounts it.",...o.parameters?.docs?.description}}};const m=["Default"];export{o as Default,m as __namedExportsOrder,d as default};
