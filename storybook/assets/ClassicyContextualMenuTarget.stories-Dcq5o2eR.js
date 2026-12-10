import{Q as r,j as e,d as i,R as c}from"./iframe-uSVgIoBg.js";import"./preload-helper-PPVm8Dsz.js";const{fn:s}=__STORYBOOK_MODULE_TEST__,o=[{id:"cut",title:"Cut",keyboardShortcut:"\u2318X",onClickFunc:s()},{id:"copy",title:"Copy",keyboardShortcut:"\u2318C",onClickFunc:s()},{id:"paste",title:"Paste",keyboardShortcut:"\u2318V",onClickFunc:s()}],u={title:"Controls/ContextualMenuTarget",component:r,decorators:[a=>e.jsx(c,{children:e.jsx("div",{style:{position:"relative",height:260,padding:24},children:e.jsx(a,{})})})]},t={args:{menuItems:o,children:e.jsx(i,{children:"Right-click me"})}},n={args:{menuItems:[{id:"panel-refresh",title:"Refresh Panel",onClickFunc:s()}],children:e.jsx("div",{style:{padding:24,border:"1px solid var(--color-system-05)"},children:e.jsx(r,{menuItems:o,children:e.jsx(i,{children:"Right-click me"})})})}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    menuItems: MENU_ITEMS,
    children: <ClassicyButton>Right-click me</ClassicyButton>
  }
}`,...t.parameters?.docs?.source},description:{story:`Right-click the button to open its menu. The provider puts a disabled Help
item first (the HIG's required leading item) because the menu has none.`,...t.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    menuItems: [{
      id: "panel-refresh",
      title: "Refresh Panel",
      onClickFunc: fn()
    }],
    children: <div style={{
      padding: 24,
      border: "1px solid var(--color-system-05)"
    }}>
                <ClassicyContextualMenuTarget menuItems={MENU_ITEMS}>
                    <ClassicyButton>Right-click me</ClassicyButton>
                </ClassicyContextualMenuTarget>
            </div>
  }
}`,...n.parameters?.docs?.source},description:{story:`Targets nest, and the innermost wins: right-click the button for its own
menu, or the surrounding panel for the panel's.`,...n.parameters?.docs?.description}}};const m=["ControlWithMenu","NestedTargets"];export{t as ControlWithMenu,n as NestedTargets,m as __namedExportsOrder,u as default};
