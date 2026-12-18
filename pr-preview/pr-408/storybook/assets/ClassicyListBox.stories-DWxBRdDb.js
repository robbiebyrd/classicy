import{at as p,j as d,r as g}from"./iframe-CP9IBOE-.js";import{a as x,C as w}from"./ClassicyAppearanceProbe-Drjdcc0h.js";import"./preload-helper-DSoylpxN.js";const{fn:m}=__STORYBOOK_MODULE_TEST__,k={title:"Controls/ListBox",component:p,decorators:[e=>d.jsx("div",{style:{width:240},children:d.jsx(e,{})})],args:{onChangeFunc:m(),onActivateFunc:m()},parameters:{docs:{description:{component:"A scrolling list of rows to select from. Use it in place of `<select\nmultiple>` or `<select size>`.\n\nIt selects one row or many. With many, a click replaces the selection, a\n\u2318-click or Ctrl-click toggles one row, and a Shift-click extends a range."}}}},o=[{value:"chicago",label:"Chicago"},{value:"charcoal",label:"Charcoal"},{value:"geneva",label:"Geneva"},{value:"monaco",label:"Monaco"},{value:"new-york",label:"New York"},{value:"palatino",label:"Palatino"}],s={args:{id:"listbox-single",label:"Font",options:o}},t={args:{id:"listbox-fits",label:"Installed modules",visibleRows:6,options:o.slice(0,3)}},a={args:{id:"listbox-exact",label:"Font",visibleRows:6,options:o}},n={args:{id:"listbox-multi",label:"Install fonts",selectionMode:"multi",options:o}},r={args:{id:"listbox-checkboxes",label:"Components",selectionMode:"multi",checkboxes:!0,options:o}},l={args:{id:"listbox-scroll",label:"Choose a printer",visibleRows:4,options:[{value:"lw",label:"LaserWriter 8500"},{value:"sw",label:"StyleWriter 1200"},{value:"iw",label:"ImageWriter II",disabled:!0},{value:"cl",label:"Color LaserWriter"},{value:"dw",label:"DeskWriter 600"},{value:"pb",label:"Personal LaserWriter"}]}},i={args:{id:"listbox-controlled",label:"Install fonts",selectionMode:"multi",options:o},render:e=>{const[b,h]=g.useState(["geneva","monaco"]);return d.jsx(p,{...e,selected:b,onChangeFunc:u=>{e.onChangeFunc?.(u),h(u)}})}},c={args:s.args,render:e=>d.jsx(w,{children:d.jsx(p,{...e})}),parameters:x()};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    id: "listbox-single",
    label: "Font",
    options: fonts
  }
}`,...s.parameters?.docs?.source},description:{story:`Single selection (the default). Tab in, then use the arrows or type a name:
the selection follows the keyboard, and Enter or a double-click activates.`,...s.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    id: "listbox-fits",
    label: "Installed modules",
    visibleRows: 6,
    options: fonts.slice(0, 3)
  }
}`,...t.parameters?.docs?.source},description:{story:"Rows that fit: three rows in a list of six (it shrinks to its rows, as the\nControl Strip control panel's does). Its vertical bar stays in the `fits`\nstate with no thumb under Platinum, and nothing scrolls: each row's label\nis one row tall (finder round 3, round 2's finding 1).\n`bin/check-list-geometry.ts` measures it.",...t.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    id: "listbox-exact",
    label: "Font",
    visibleRows: 6,
    options: fonts
  }
}`,...a.parameters?.docs?.source},description:{story:`Exactly as many rows as show (six of six, Easy Open's list): its rows end
at the viewport's bottom with nothing to scroll.`,...a.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    id: "listbox-multi",
    label: "Install fonts",
    selectionMode: "multi",
    options: fonts
  }
}`,...n.parameters?.docs?.source},description:{story:"Multi selection: \u2318/Ctrl-click toggles, Shift-click (or Shift-arrows) extends a range.",...n.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    id: "listbox-checkboxes",
    label: "Components",
    selectionMode: "multi",
    checkboxes: true,
    options: fonts
  }
}`,...r.parameters?.docs?.source},description:{story:`\`checkboxes\` on a multi list: a check box before each row, a click or Space
toggling that row alone and the arrows moving without choosing (WIG Ch.7
"Extended and Multiple Selection List Boxes", pp.122-123, Figure 7.15).
The base sheet hides the box, so under Platinum and System 7 the chosen
rows highlight as in any multi list; Windows 98 draws the flat check box
and leaves the chosen rows plain.`,...r.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    id: "listbox-scroll",
    label: "Choose a printer",
    visibleRows: 4,
    options: [{
      value: "lw",
      label: "LaserWriter 8500"
    }, {
      value: "sw",
      label: "StyleWriter 1200"
    }, {
      value: "iw",
      label: "ImageWriter II",
      disabled: true
    }, {
      value: "cl",
      label: "Color LaserWriter"
    }, {
      value: "dw",
      label: "DeskWriter 600"
    }, {
      value: "pb",
      label: "Personal LaserWriter"
    }]
  }
}`,...l.parameters?.docs?.source},description:{story:"`visibleRows` caps the height at four rows so the list scrolls; a disabled\noption is dimmed and cannot be selected.",...l.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    id: "listbox-controlled",
    label: "Install fonts",
    selectionMode: "multi",
    options: fonts
  },
  render: args => {
    const [selected, setSelected] = useState(["geneva", "monaco"]);
    return <ClassicyListBox {...args} selected={selected} onChangeFunc={values => {
      args.onChangeFunc?.(values);
      setSelected(values);
    }} />;
  }
}`,...i.parameters?.docs?.source},description:{story:"Controlled use: the story owns `selected` and feeds `onChangeFunc` back into\nit, starting with two fonts already chosen.",...i.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: Single.args,
  render: (args: ComponentProps<typeof ClassicyListBox>) => <ClassicyAppearanceProbe>
            <ClassicyListBox {...args} />
        </ClassicyAppearanceProbe>,
  parameters: appearanceHooksParameters()
}`,...c.parameters?.docs?.source},description:{story:"The Appearance Package hook surface, under the Storybook probe package:\nevery root `decorate()` reaches is outlined (green while pressed), and every\nevent the component emits is logged in the Actions panel.",...c.parameters?.docs?.description}}};const C=["Single","Fits","ExactlyVisibleRows","MultiSelect","Checkboxes","ScrollingWithDisabled","Controlled","AppearanceHooks"];export{c as AppearanceHooks,r as Checkboxes,i as Controlled,a as ExactlyVisibleRows,t as Fits,n as MultiSelect,l as ScrollingWithDisabled,s as Single,C as __namedExportsOrder,k as default};
