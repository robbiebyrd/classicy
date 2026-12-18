import{aV as f,aW as l,aX as g,aY as c,j as t,r as p}from"./iframe-Dmw-YIHH.js";import{a as y,C as S}from"./ClassicyAppearanceProbe-yzhb60e1.js";import"./preload-helper-D1xGrsru.js";const A={title:"Controls/Tree",component:c,parameters:{docs:{description:{component:`An outline: rows that open to show the rows inside them. Use it for anything
nested, such as folders or a table of contents.

A row can carry an icon and small buttons, and rows can be made selectable.`}}}},u=[{id:"system",label:"System Folder",leftIcon:g,defaultOpen:!0,children:[{id:"fonts",label:"Fonts",leftIcon:f,children:[{id:"charcoal",label:"Charcoal",buttons:[{label:"Open",onClickFunc:()=>alert("Open Charcoal")}]},{id:"geneva",label:"Geneva",buttons:[{label:"Open",onClickFunc:()=>alert("Open Geneva")}]}]},{id:"apple-menu",label:"Apple Menu Items",leftIcon:l,rightIcon:l,children:[{id:"calculator",label:"Calculator",rightIcon:l,buttons:[{label:"Get Info",onClickFunc:()=>alert("Get Info: Calculator")}]}]}]},{id:"readme",label:"Read Me",buttons:[{label:"Open",isDefault:!0,onClickFunc:()=>alert("Open Read Me")}]}],a={args:{nodes:u}},n={args:{nodes:u.map(e=>({...e,defaultOpen:!1}))}},s={args:{selectionMode:"multi",selectedIds:["kept"],nodes:[{id:"root",label:"Documents",defaultOpen:!0,children:[{id:"kept",label:"Kept file"},{id:"grayed",label:"Grayed file",disabled:!0},{id:"plain",label:"Plain file",buttons:[{label:"Edit"},{label:"Remove"}]}]}]}},v=()=>{const[e,m]=p.useState([]),[i,b]=p.useState();return t.jsxs("div",{children:[t.jsx(c,{selectionMode:"single",selectedIds:e,onSelectNode:d=>m([d]),onActivateNode:(d,h)=>b(h.label),nodes:[{id:"projects",label:"Projects",defaultOpen:!0,branchSelectable:!0,children:[{id:"budget",label:"Budget"},{id:"schedule",label:"Schedule"},{id:"archive",label:"Archive",selectable:!1}]}]}),t.jsxs("p",{children:["Selected: ",e.join(", ")||"none",i?` \u2014 opened \u201C${i}\u201D`:""]})]})},r={render:()=>t.jsx(v,{})},o={args:a.args,render:e=>t.jsx(S,{children:t.jsx(c,{...e})}),parameters:y()};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    nodes
  }
}`,...a.parameters?.docs?.source},description:{story:'A navigation tree (`selectionMode` `"none"`): click a branch or its\ntriangle to expand it, focus a row and use Up/Down, Home/End, \u2318\u2192 / \u2318\u2190 or\ntype a label\'s first letters. Shows left and right icons and per-leaf\npush buttons; System Folder starts open via `defaultOpen`.',...a.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    nodes: nodes.map(n => ({
      ...n,
      defaultOpen: false
    }))
  }
}`,...n.parameters?.docs?.source},description:{story:"The same tree with every branch collapsed on mount.",...n.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    selectionMode: "multi",
    selectedIds: ["kept"],
    nodes: [{
      id: "root",
      label: "Documents",
      defaultOpen: true,
      children: [{
        id: "kept",
        label: "Kept file"
      }, {
        id: "grayed",
        label: "Grayed file",
        disabled: true
      }, {
        id: "plain",
        label: "Plain file",
        buttons: [{
          label: "Edit"
        }, {
          label: "Remove"
        }]
      }]
    }]
  }
}`,...s.parameters?.docs?.source},description:{story:'A selectable tree with a fixed `selectedIds`: "Kept file" is highlighted,\n"Grayed file" is `disabled` (dimmed and inert), and "Plain file" carries two\nleaf buttons. Because selection is fully controlled, clicks here change\nnothing. See `InteractiveSelection` for the wiring.',...s.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  render: () => <InteractiveTree />
}`,...r.parameters?.docs?.source},description:{story:'Controlled selection wired up: `onSelectNode` feeds `selectedIds`, and a\ndouble-click on a leaf fires `onActivateNode`. "Projects" is\n`branchSelectable`, so a single click selects it and a double-click\ntoggles it; "Archive" opts out with `selectable: false`.',...r.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: Default.args,
  render: (args: ComponentProps<typeof ClassicyTree>) => <ClassicyAppearanceProbe>
            <ClassicyTree {...args} />
        </ClassicyAppearanceProbe>,
  parameters: appearanceHooksParameters()
}`,...o.parameters?.docs?.source},description:{story:"The Appearance Package hook surface, under the Storybook probe package:\nevery root `decorate()` reaches is outlined (green while pressed), and every\nevent the component emits is logged in the Actions panel.",...o.parameters?.docs?.description}}};const w=["Default","StartCollapsed","SelectableWithDisabled","InteractiveSelection","AppearanceHooks"];export{o as AppearanceHooks,a as Default,r as InteractiveSelection,s as SelectableWithDisabled,n as StartCollapsed,w as __namedExportsOrder,A as default};
