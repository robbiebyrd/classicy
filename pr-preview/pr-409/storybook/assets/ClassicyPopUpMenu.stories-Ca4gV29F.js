import{U as d,j as s}from"./iframe-D4ZBtDSw.js";import{a as u,C as m}from"./ClassicyAppearanceProbe-CNvam7eF.js";import"./preload-helper-D1xGrsru.js";const{fn:g}=__STORYBOOK_MODULE_TEST__,h=[{value:"geneva",label:"Geneva"},{value:"chicago",label:"Chicago"},{value:"monaco",label:"Monaco"},{value:"charcoal",label:"Charcoal"}],f={title:"Controls/PopUpMenu",component:d,args:{options:h,onChangeFunc:g()},parameters:{docs:{description:{component:`A button that shows the current choice and opens a menu of the others. Use
it in place of \`<select>\`, to choose one value from a list.

The menu opens over the window, so the window never clips it.`}}}},o={args:{id:"popup-default",selected:"geneva"}},a={args:{id:"popup-label",label:"Font:",labelPosition:"left",selected:"chicago"}},n={args:{id:"popup-mini",size:"mini",selected:"monaco"}},r={args:{id:"popup-placeholder",placeholder:"Select a font\u2026"}},t={args:{id:"popup-disabled",selected:"charcoal",disabled:!0}},b=["January","February","March","April","May","June","July","August","September","October","November","December"],p={args:{id:"popup-aligned",label:"Month:",labelPosition:"left",selected:"september",options:b.map(e=>({value:e.toLowerCase(),label:e}))}},i={args:{id:"popup-grouped",label:"Sound:",selected:"sosumi",options:[{value:"none",label:"None"},{groupLabel:"Alert Sounds",options:[{value:"sosumi",label:"Sosumi"},{value:"quack",label:"Quack"},{value:"wild-eep",label:"Wild Eep"}]},{groupLabel:"System Sounds",options:[{value:"boot",label:"Boot Chime"},{value:"beep",label:"Simple Beep"}]}]}},l={args:{id:"popup-sizes"},render:e=>s.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:8},children:[s.jsx(d,{...e,id:"popup-size-small",size:"small",selected:"geneva"}),s.jsx(d,{...e,id:"popup-size-medium",size:"medium",selected:"geneva"}),s.jsx(d,{...e,id:"popup-size-large",size:"large",selected:"geneva"})]})},c={args:o.args,render:e=>s.jsx(m,{children:s.jsx(d,{...e})}),parameters:u()};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    id: "popup-default",
    selected: "geneva"
  }
}`,...o.parameters?.docs?.source},description:{story:"A bare pop-up menu showing its current item; open it to see the checkmark.",...o.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    id: "popup-label",
    label: "Font:",
    labelPosition: "left",
    selected: "chicago"
  }
}`,...a.parameters?.docs?.source},description:{story:"A label to the left of the button: the usual dialog-row layout.",...a.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    id: "popup-mini",
    size: "mini",
    selected: "monaco"
  }
}`,...n.parameters?.docs?.source},description:{story:'The menu-only `"mini"` size, for dense palettes and toolbars.',...n.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    id: "popup-placeholder",
    placeholder: "Select a font\u2026"
  }
}`,...r.parameters?.docs?.source},description:{story:"With no `selected` value the button shows the placeholder and nothing is\nchecked; the menu grows down (or flips up) instead of aligning on an item.",...r.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    id: "popup-disabled",
    selected: "charcoal",
    disabled: true
  }
}`,...t.parameters?.docs?.source},description:{story:"A disabled pop-up: the button is dimmed and does not open.",...t.parameters?.docs?.description}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    id: "popup-aligned",
    label: "Month:",
    labelPosition: "left",
    selected: "september",
    options: MONTHS.map(month => ({
      value: month.toLowerCase(),
      label: month
    }))
  }
}`,...p.parameters?.docs?.source},description:{story:`Long enough to scroll: opening it puts the *selected* item right over the
button (Mac OS 8 aligned pop-up, HIGOS8 p.33) and scrolls the list so that
selection lands on the pointer, rather than always opening from the top.`,...p.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    id: "popup-grouped",
    label: "Sound:",
    selected: "sosumi",
    options: [{
      value: "none",
      label: "None"
    }, {
      groupLabel: "Alert Sounds",
      options: [{
        value: "sosumi",
        label: "Sosumi"
      }, {
        value: "quack",
        label: "Quack"
      }, {
        value: "wild-eep",
        label: "Wild Eep"
      }]
    }, {
      groupLabel: "System Sounds",
      options: [{
        value: "boot",
        label: "Boot Chime"
      }, {
        value: "beep",
        label: "Simple Beep"
      }]
    }]
  }
}`,...i.parameters?.docs?.source},description:{story:"The `<optgroup>` equivalent: `{ groupLabel, options }` entries render titled,\nnon-selectable groups, mixed freely with plain options.",...i.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    id: "popup-sizes"
  },
  render: args => <div style={{
    display: "flex",
    flexDirection: "column",
    gap: 8
  }}>
            <ClassicyPopUpMenu {...args} id="popup-size-small" size="small" selected="geneva" />
            <ClassicyPopUpMenu {...args} id="popup-size-medium" size="medium" selected="geneva" />
            <ClassicyPopUpMenu {...args} id="popup-size-large" size="large" selected="geneva" />
        </div>
}`,...l.parameters?.docs?.source},description:{story:"The `small`, `medium` and `large` sizes stacked for comparison (`mini` has its own story).",...l.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: Default.args,
  render: (args: ComponentProps<typeof ClassicyPopUpMenu>) => <ClassicyAppearanceProbe>
            <ClassicyPopUpMenu {...args} />
        </ClassicyAppearanceProbe>,
  parameters: appearanceHooksParameters()
}`,...c.parameters?.docs?.source},description:{story:"The Appearance Package hook surface, under the Storybook probe package:\nevery root `decorate()` reaches is outlined (green while pressed), and every\nevent the component emits is logged in the Actions panel.",...c.parameters?.docs?.description}}};const P=["Default","WithLabel","Mini","Placeholder","Disabled","AlignedLongList","Grouped","Sizes","AppearanceHooks"];export{p as AlignedLongList,c as AppearanceHooks,o as Default,t as Disabled,i as Grouped,n as Mini,r as Placeholder,l as Sizes,a as WithLabel,P as __namedExportsOrder,f as default};
