import{ao as r,j as i}from"./iframe-fHVVhFGk.js";import{a as p,d as s,S as c}from"./helpers-CoUQa8CP.js";import"./preload-helper-CPFsBEwK.js";const{fn:d}=__STORYBOOK_MODULE_TEST__,l="storybook.app",g={title:"Dialogs/InputDialog",component:r,parameters:{...s,docs:{...s.docs,description:{component:`A dialog that asks for one line of text, with OK and Cancel. Use it for a
quick question, such as a new folder's name.

A \`validate\` function dims OK until the text is acceptable. By default, any
text that is not blank is.`}}},args:{appId:l,onConfirm:d(),onCancel:d()},render:e=>i.jsx(c,{id:l,name:"Storybook",children:i.jsx(r,{...e})})},a={args:{id:"input-dialog-default",title:"Find",prompt:"Find what:"}},t={args:{id:"input-dialog-prefilled",title:"New Folder",prompt:"Name of new folder:",initialValue:"untitled folder",confirmLabel:"Create"}},n={args:{id:"input-dialog-validation",title:"Rename",prompt:"New name (31 characters max, no colons):",initialValue:"Report: Q3",confirmLabel:"Rename",validate:e=>e.trim().length>0&&e.length<=31&&!e.includes(":")}},o={args:{id:"input-dialog-password",title:"Connect to Server",prompt:"Password for \u201CMacintosh HD\u201D:",inputType:"password",icon:p,cancelLabel:"Don\u2019t Connect",confirmLabel:"Connect"}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    id: "input-dialog-default",
    title: "Find",
    prompt: "Find what:"
  }
}`,...a.parameters?.docs?.source},description:{story:`A labeled prompt with an empty field. The default validator requires a
non-blank value, so OK stays dimmed until you type something.`,...a.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    id: "input-dialog-prefilled",
    title: "New Folder",
    prompt: "Name of new folder:",
    initialValue: "untitled folder",
    confirmLabel: "Create"
  }
}`,...t.parameters?.docs?.source},description:{story:`Finder's New Folder prompt: the field opens holding "untitled folder", already
selected so typing replaces it.`,...t.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    id: "input-dialog-validation",
    title: "Rename",
    prompt: "New name (31 characters max, no colons):",
    initialValue: "Report: Q3",
    confirmLabel: "Rename",
    validate: (name: string) => name.trim().length > 0 && name.length <= 31 && !name.includes(":")
  }
}`,...n.parameters?.docs?.source},description:{story:"A custom `validate`: Mac OS file names are at most 31 characters and may not\ncontain a colon. The field opens holding an invalid name, so the default\nbutton is dimmed and Return does nothing until the name is fixed.",...n.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    id: "input-dialog-password",
    title: "Connect to Server",
    prompt: "Password for \u201CMacintosh HD\u201D:",
    inputType: "password",
    icon: SB_ICON,
    cancelLabel: "Don\u2019t Connect",
    confirmLabel: "Connect"
  }
}`,...o.parameters?.docs?.source},description:{story:'A password prompt: `inputType: "password"` passes through to the native\n`<input>`, masking the text, and `icon` adds a leading icon beside the\nprompt. `cancelLabel` and `confirmLabel` rename both buttons.',...o.parameters?.docs?.description}}};const h=["Default","Prefilled","Validation","PasswordWithIcon"];export{a as Default,o as PasswordWithIcon,t as Prefilled,n as Validation,h as __namedExportsOrder,g as default};
