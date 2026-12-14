import{V as t}from"./iframe-kCBbEI2y.js";import"./preload-helper-DSoylpxN.js";const{fn:s}=__STORYBOOK_MODULE_TEST__,l={title:"Controls/Spinner",component:t,args:{onChangeFunc:s(),onEnterFunc:s()},parameters:{docs:{description:{component:'A number field with little arrows that step the value up and down. Use it in\nplace of `<input type="number">`.\n\nA typed or stepped value is kept within `minValue` and `maxValue`.'}}}},e={args:{id:"spin-default",labelTitle:"Font Size",prefillValue:12,minValue:9,maxValue:72}},a={args:{id:"spin-large",labelTitle:"Cache Size (K):",labelPosition:"left",prefillValue:512,minValue:32,maxValue:65536}},r={args:{id:"spin-wrap",labelTitle:"Hour",labelPosition:"left",prefillValue:12,minValue:1,maxValue:12,wrap:!0}},n={args:{id:"spin-disabled",labelTitle:"Copies",prefillValue:1,disabled:!0}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    id: "spin-default",
    labelTitle: "Font Size",
    prefillValue: 12,
    minValue: 9,
    maxValue: 72
  }
}`,...e.parameters?.docs?.source},description:{story:`A number field with little arrows, clamped to 9\u201372. Click an arrow to step
by one, or hold it to auto-repeat; with the field focused, Up and Down
Arrow step by one too.`,...e.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    id: "spin-large",
    labelTitle: "Cache Size (K):",
    labelPosition: "left",
    prefillValue: 512,
    minValue: 32,
    maxValue: 65536
  }
}`,...a.parameters?.docs?.source},description:{story:`A wide range: hold an arrow and the step grows tenfold every three seconds
(1, 10, 100\u2026), so large values are quick to reach. The field is sized to fit
the longer bound.`,...a.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    id: "spin-wrap",
    labelTitle: "Hour",
    labelPosition: "left",
    prefillValue: 12,
    minValue: 1,
    maxValue: 12,
    wrap: true
  }
}`,...r.parameters?.docs?.source},description:{story:`\`wrap\`: past 12 the hour comes round to 1, and below 1 to 12, by the arrows
or the Up and Down keys, as Windows' spin boxes typically do (WIG Ch.7
"Spin Boxes", p.128). A typed value is still clamped.`,...r.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    id: "spin-disabled",
    labelTitle: "Copies",
    prefillValue: 1,
    disabled: true
  }
}`,...n.parameters?.docs?.source},description:{story:"A disabled spinner: neither the field nor the arrows respond.",...n.parameters?.docs?.description}}};const p=["Default","LargeRange","Wrap","Disabled"];export{e as Default,n as Disabled,a as LargeRange,r as Wrap,p as __namedExportsOrder,l as default};
