import{j as a,A as c,D as d,E as m,a as l,r as u,u as A}from"./iframe-CTmp4zvI.js";import{d as i}from"./helpers-DBYTPRX7.js";import"./preload-helper-lAYhQTc8.js";const O={title:"Desktop/Control Panels",parameters:{...i,docs:{...i.docs,description:{component:`Three of the bundled control panels, each drawn as the original lays it out:
Easy Open, Date & Time and Apple Menu Options. Use these stories to check a
panel's layout against its reference.

The control panels are apps, and the desktop mounts them for you.`}}}},t=({id:r,name:o})=>{const p=A();return u.useEffect(()=>{p({type:"ClassicyAppOpen",app:{id:r,name:o,icon:""}})},[p,r,o]),null},e={render:()=>a.jsx(t,{id:l,name:m})},s={render:()=>a.jsx(t,{id:d,name:"Date and Time Manager"})},n={render:()=>a.jsx(t,{id:c,name:"Apple Menu Options"})};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  render: () => <OpenPanel id={EASY_OPEN_APP_ID} name={EASY_OPEN_APP_NAME} />
}`,...e.parameters?.docs?.source},description:{story:`The Mac OS Easy Open control panel, as Mac OS 8.1 lays it out, its window
as wide as its contents, so neither "Translate 'TEXT' documents" nor
Delete Preferences\u2026 is cut at its edge (\`bin/check-control-panel-geometry.ts\`
measures it).`,...e.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  render: () => <OpenPanel id={DATE_AND_TIME_MANAGER_APP_ID} name="Date and Time Manager" />
}`,...s.parameters?.docs?.source},description:{story:"The Date & Time control panel, as Mac OS 8.5 lays it out; its buttons\nopen Date Formats, Time Formats, Set Time Zone, Server Options and Clock\nOptions (`bin/check-control-panel-geometry.ts` measures each).",...s.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  render: () => <OpenPanel id={APPLE_MENU_OPTIONS_APP_ID} name="Apple Menu Options" />
}`,...n.parameters?.docs?.source},description:{story:`The Apple Menu Options control panel, as Mac OS 8.5 draws it: one group
titled by its checkbox, "Remember recently used items:", its count
fields 38 x 22 on a 45-px pitch under Platinum.`,...n.parameters?.docs?.description}}};const T=["EasyOpen","DateAndTime","AppleMenuOptions"];export{n as AppleMenuOptions,s as DateAndTime,e as EasyOpen,T as __namedExportsOrder,O as default};
