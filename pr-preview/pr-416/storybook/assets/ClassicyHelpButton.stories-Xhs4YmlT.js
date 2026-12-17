import{am as o,j as e,d as i,S as l}from"./iframe-CTmp4zvI.js";import"./preload-helper-lAYhQTc8.js";const{fn:p}=__STORYBOOK_MODULE_TEST__,u={title:"Controls/HelpButton",component:o,args:{onClickFunc:p()},parameters:{docs:{description:{component:`The small button that opens help for a dialog. Use it in a dialog that has
help to offer.

Where it goes is the dialog's job, not the button's. Platinum's guidelines
put it at the lower left, level with the push buttons, or at the upper right
when the dialog has none.`}}}},t={},s={args:{disabled:!0}},r={render:n=>e.jsxs("div",{style:{display:"flex",alignItems:"flex-end",gap:12,width:320},children:[e.jsx(o,{...n}),e.jsx("span",{style:{marginLeft:"auto"}}),e.jsx(i,{children:"Cancel"}),e.jsx(i,{isDefault:!0,children:"OK"})]})},a={render:n=>e.jsxs("div",{style:{display:"flex",alignItems:"flex-start",width:320},children:[e.jsx(l,{id:"help-story-name",labelTitle:"Name"}),e.jsx("span",{style:{marginLeft:"auto"}}),e.jsx(o,{...n})]})};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source},description:{story:'The 20 \xD7 21 Help button with its standard glyph and the accessible name "Help".',...t.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    disabled: true
  }
}`,...s.parameters?.docs?.source},description:{story:"A dimmed Help button, for when no help is available in the current context.",...s.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  render: args => <div style={{
    display: "flex",
    alignItems: "flex-end",
    gap: 12,
    width: 320
  }}>
            <ClassicyHelpButton {...args} />
            <span style={{
      marginLeft: "auto"
    }} />
            <ClassicyButton>Cancel</ClassicyButton>
            <ClassicyButton isDefault>OK</ClassicyButton>
        </div>
}`,...r.parameters?.docs?.source},description:{story:"HIGOS8 Figure 3-36, the preferred spot: lower left, aligned with the bottom\nof the push buttons. In a right-aligned row, `margin-right: auto` pushes it\nto the far left.",...r.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: args => <div style={{
    display: "flex",
    alignItems: "flex-start",
    width: 320
  }}>
            <ClassicyInput id="help-story-name" labelTitle="Name" />
            <span style={{
      marginLeft: "auto"
    }} />
            <ClassicyHelpButton {...args} />
        </div>
}`,...a.parameters?.docs?.source},description:{story:`HIGOS8 Figure 3-37: with no push buttons, or no room for it lower left,
the Help button goes in the upper right corner.`,...a.parameters?.docs?.description}}};const h=["Default","Disabled","LowerLeft","UpperRight"];export{t as Default,s as Disabled,r as LowerLeft,a as UpperRight,h as __namedExportsOrder,u as default};
