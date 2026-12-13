import{x as l,j as i}from"./iframe-CCwaHi7y.js";import{a as p,C as m}from"./ClassicyAppearanceProbe-reT_jn4R.js";import"./preload-helper-PPVm8Dsz.js";const{fn:h}=__STORYBOOK_MODULE_TEST__,g={title:"Controls/Checkbox",component:l,args:{onClickFunc:h()},parameters:{docs:{description:{component:`A checkbox: a setting that is on or off, whatever the settings around it
are. Use it in place of \`<input type="checkbox">\`, which it renders.

It has a third, mixed state for a setting that is on for only part of a
selection. Clicking the box or its label toggles it.`}}}},e={args:{id:"cb-checked",checked:!0,label:"Enable AppleTalk"}},a={args:{id:"cb-unchecked",checked:!1,label:"Show Balloons"}},r={args:{id:"cb-mixed",mixed:!0,label:"Partially Selected"}},s={args:{id:"cb-disabled",disabled:!0,checked:!0,label:"Locked"}},t={args:{id:"cb-default",checked:!0,isDefault:!0,label:"Use as default"}},o={args:{id:"cb-x-mark",checked:!0,mark:"x",label:"Enable AppleTalk"}},c={args:{id:"cb-label-left",checked:!0,labelPosition:"left",label:"Remember password"}},n={args:e.args,render:d=>i.jsx(m,{children:i.jsx(l,{...d})}),parameters:p()};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    id: "cb-checked",
    checked: true,
    label: "Enable AppleTalk"
  }
}`,...e.parameters?.docs?.source},description:{story:"The on state, drawn with the standard checkmark.",...e.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    id: "cb-unchecked",
    checked: false,
    label: "Show Balloons"
  }
}`,...a.parameters?.docs?.source},description:{story:"The off state. Click the box or its label to toggle it; `onClickFunc` receives the new value.",...a.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    id: "cb-mixed",
    mixed: true,
    label: "Partially Selected"
  }
}`,...r.parameters?.docs?.source},description:{story:'The mixed state: a dash meaning "on for part of the selection". It shows\nregardless of `checked` until the caller clears `mixed`.',...r.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    id: "cb-disabled",
    disabled: true,
    checked: true,
    label: "Locked"
  }
}`,...s.parameters?.docs?.source},description:{story:"A disabled checkbox keeps its value but dims, along with its label, and ignores clicks.",...s.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    id: "cb-default",
    checked: true,
    isDefault: true,
    label: "Use as default"
  }
}`,...t.parameters?.docs?.source},description:{story:"`isDefault` rings the box in the theme accent color while it is on or\npressed: the same emphasis a default radio button gets.",...t.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    id: "cb-x-mark",
    checked: true,
    mark: "x",
    label: "Enable AppleTalk"
  }
}`,...o.parameters?.docs?.source},description:{story:'`mark="x"` swaps the checkmark for an "x": the HIG\'s localization opt-in\n(p.28) for locales where a checkmark is not culturally acceptable.',...o.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    id: "cb-label-left",
    checked: true,
    labelPosition: "left",
    label: "Remember password"
  }
}`,...c.parameters?.docs?.source},description:{story:'`labelPosition="left"` puts the label before the box.',...c.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: Checked.args,
  render: (args: ComponentProps<typeof ClassicyCheckbox>) => <ClassicyAppearanceProbe>
            <ClassicyCheckbox {...args} />
        </ClassicyAppearanceProbe>,
  parameters: appearanceHooksParameters()
}`,...n.parameters?.docs?.source},description:{story:"The Appearance Package hook surface, under the Storybook probe package:\nevery root `decorate()` reaches is outlined (green while pressed), and every\nevent the component emits is logged in the Actions panel.",...n.parameters?.docs?.description}}};const f=["Checked","Unchecked","Mixed","Disabled","Default","XMark","LabelOnLeft","AppearanceHooks"];export{n as AppearanceHooks,e as Checked,t as Default,s as Disabled,c as LabelOnLeft,r as Mixed,a as Unchecked,o as XMark,f as __namedExportsOrder,g as default};
