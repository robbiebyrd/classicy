import{aq as l,j as t,ar as h,r as b,C as y}from"./iframe-CkZWCs5x.js";import{d as g,S as w}from"./helpers-CIPE0OUC.js";import"./preload-helper-CPFsBEwK.js";const{fn:u}=__STORYBOOK_MODULE_TEST__,i="storybook.app",S={title:"Controls/KeyboardEquivalentField",component:l,parameters:g,args:{id:"kbd-equivalent",appId:i,onChange:u()},parameters:{docs:{description:{component:`A field that shows a command's keyboard shortcut, with a button to change
it. Use it in a preferences window to let a person choose their own
shortcut.

The button opens a dialog that records the new keys. The dialog refuses a
combination with no command key, and one that a command listed in \`inUse\`
already has.`}}}},r=({initial:e,...d})=>{const[p,m]=b.useState(e);return t.jsx(w,{id:i,name:"Storybook",children:t.jsx(y,{id:"kbd-equivalent-panel",appId:i,title:"Custom Settings",initialSize:[380,0],initialPosition:[40,60],resizable:!1,scrollable:!1,children:t.jsx("div",{style:{padding:12},children:t.jsx(l,{...d,value:p,onChange:c=>{d.onChange(c),m(c)}})})})})},n={render:e=>t.jsx(r,{...e,initial:"\u2303\u2318S",description:"This key combination will show and hide the custom settings."})},a={render:e=>t.jsx(r,{...e,initial:"\u2318K",inUse:h([{id:"new",title:"New Folder",keyboardShortcut:"\u2318N"},{id:"open",title:"Open\u2026",keyboardShortcut:"\u2318O"}]),onHelp:u()})},s={render:e=>t.jsx(r,{...e,initial:"\u2318K",disabled:!0})},o={render:e=>t.jsx(r,{...e,initial:"\u2325K",requireCommandKey:!1,description:"Option-based combinations are accepted here."})};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  render: args => <InControlPanel {...args} initial="\u2303\u2318S" description="This key combination will show and hide the custom settings." />
}`,...n.parameters?.docs?.source},description:{story:`HIGOS8 Figures 6-8 to 6-10: click the button, type a combination with the
command key, then OK. A combination without one is refused with an alert.`,...n.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: args => <InControlPanel {...args} initial="\u2318K" inUse={keyboardEquivalentsInUse([{
    id: "new",
    title: "New Folder",
    keyboardShortcut: "\u2318N"
  }, {
    id: "open",
    title: "Open\u2026",
    keyboardShortcut: "\u2318O"
  }])} onHelp={fn()} />
}`,...a.parameters?.docs?.source},description:{story:"The second HIG alert case: the combination is already in use. These menu\ncommands are passed as `inUse` (via `keyboardEquivalentsInUse`), so typing\n\u2318N or \u2318O names its owner; `onHelp` adds a Help button to that alert.",...a.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  render: args => <InControlPanel {...args} initial="\u2318K" disabled />
}`,...s.parameters?.docs?.source},description:{story:"A disabled field: the current equivalent is shown but cannot be changed.",...s.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  render: args => <InControlPanel {...args} initial="\u2325K" requireCommandKey={false} description="Option-based combinations are accepted here." />
}`,...o.parameters?.docs?.source},description:{story:"`requireCommandKey={false}` lifts the command-key rule, e.g. for web\nshortcuts built on Option (\u2325), which the browser reserves far less than \u2318.",...o.parameters?.docs?.description}}};const K=["Default","WithMenuConflicts","Disabled","WithoutCommandKeyRule"];export{n as Default,s as Disabled,a as WithMenuConflicts,o as WithoutCommandKeyRule,K as __namedExportsOrder,S as default};
