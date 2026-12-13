import{w as n,X as i}from"./iframe-CCwaHi7y.js";import"./preload-helper-PPVm8Dsz.js";const d={title:"Controls/ControlLabel",component:i,parameters:{docs:{description:{component:"The text that names a control. Use it in place of `<label>`, which it\nrenders.\n\nClassicy's own controls already draw one from their `label` or `labelTitle`\nprops, so reach for it only to label a control of your own."}}}},e={args:{label:"Printer Name"}},r={args:{label:"Get Info",icon:n.system.info}},s={args:{label:"Section Heading",labelSize:"large"}},a={args:{label:"Unavailable Option",disabled:!0}},o={args:{label:"Caption",labelSize:"small"}},t={args:{label:"Get Info",icon:n.system.info,iconSize:"sm",direction:"right"}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    label: "Printer Name"
  }
}`,...e.parameters?.docs?.source},description:{story:"A plain medium-size label in the theme's UI font.",...e.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    label: "Get Info",
    icon: ClassicyIcons.system.info as string
  }
}`,...r.parameters?.docs?.source},description:{story:"`icon` draws a picture before the text (32px by default; `iconSize` takes `sm` or `lg`).",...r.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    label: "Section Heading",
    labelSize: "large"
  }
}`,...s.parameters?.docs?.source},description:{story:'`labelSize="large"`: double-size text.',...s.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    label: "Unavailable Option",
    disabled: true
  }
}`,...a.parameters?.docs?.source},description:{story:"`disabled` draws the text in the HIG's dimmed gray, for a label whose control is inactive.",...a.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    label: "Caption",
    labelSize: "small"
  }
}`,...o.parameters?.docs?.source},description:{story:'`labelSize="small"`: text at 80% of the UI font size.',...o.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    label: "Get Info",
    icon: ClassicyIcons.system.info as string,
    iconSize: "sm",
    direction: "right"
  }
}`,...t.parameters?.docs?.source},description:{story:'`direction="right"` reverses the row, so the icon follows the text.',...t.parameters?.docs?.description}}};const p=["Default","WithIcon","Large","Disabled","Small","IconAfterText"];export{e as Default,a as Disabled,t as IconAfterText,s as Large,o as Small,r as WithIcon,p as __namedExportsOrder,d as default};
