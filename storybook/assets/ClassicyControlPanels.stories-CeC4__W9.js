import{j as r,A as i,D as c,E as d,a as m,r as l,u}from"./iframe-Cn4LBQpT.js";import{d as A}from"./helpers-7bzGC_-b.js";import"./preload-helper-PPVm8Dsz.js";const O={title:"Desktop/Control Panels",parameters:A},n=({id:t,name:o})=>{const p=u();return l.useEffect(()=>{p({type:"ClassicyAppOpen",app:{id:t,name:o,icon:""}})},[p,t,o]),null},e={render:()=>r.jsx(n,{id:m,name:d})},s={render:()=>r.jsx(n,{id:c,name:"Date and Time Manager"})},a={render:()=>r.jsx(n,{id:i,name:"Apple Menu Options"})};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  render: () => <OpenPanel id={EASY_OPEN_APP_ID} name={EASY_OPEN_APP_NAME} />
}`,...e.parameters?.docs?.source},description:{story:`The Mac OS Easy Open control panel, as Mac OS 8.1 lays it out, its window
as wide as its contents, so neither "Translate 'TEXT' documents" nor
Delete Preferences\u2026 is cut at its edge (\`bin/check-control-panel-geometry.ts\`
measures it).`,...e.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  render: () => <OpenPanel id={DATE_AND_TIME_MANAGER_APP_ID} name="Date and Time Manager" />
}`,...s.parameters?.docs?.source},description:{story:"The Date & Time control panel, as Mac OS 8.5 lays it out; its buttons\nopen Date Formats, Time Formats, Set Time Zone, Server Options and Clock\nOptions (`bin/check-control-panel-geometry.ts` measures each).",...s.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: () => <OpenPanel id={APPLE_MENU_OPTIONS_APP_ID} name="Apple Menu Options" />
}`,...a.parameters?.docs?.source},description:{story:`The Apple Menu Options control panel, as Mac OS 8.5 draws it: one group
titled by its checkbox, "Remember recently used items:", its count
fields 38 x 22 on a 45-px pitch under Platinum.`,...a.parameters?.docs?.description}}};const D=["EasyOpen","DateAndTime","AppleMenuOptions"];export{a as AppleMenuOptions,s as DateAndTime,e as EasyOpen,D as __namedExportsOrder,O as default};
