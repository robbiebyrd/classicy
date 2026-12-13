import{j as e,d as r,Q as c}from"./iframe-CCwaHi7y.js";import{C as o}from"./ClassicyContextualMenuTarget-BFckPuh7.js";import"./preload-helper-PPVm8Dsz.js";const{fn:s}=__STORYBOOK_MODULE_TEST__,i=[{id:"cut",title:"Cut",keyboardShortcut:"\u2318X",onClickFunc:s()},{id:"copy",title:"Copy",keyboardShortcut:"\u2318C",onClickFunc:s()},{id:"paste",title:"Paste",keyboardShortcut:"\u2318V",onClickFunc:s()}],m={title:"Controls/ContextualMenuTarget",component:o,decorators:[a=>e.jsx(c,{children:e.jsx("div",{style:{position:"relative",height:260,padding:24},children:e.jsx(a,{})})})],parameters:{docs:{description:{component:`Gives its children a contextual menu: the menu that opens on a right-click.
Wrap any element in it and pass \`menuItems\`. The keyboard opens the menu
too, with Shift+F10 or the Application key.

Contextual menus resolve innermost first: a target wins over its window's
\`contextMenu\`, which wins over the app's, then the desktop's.`}}}},t={args:{menuItems:i,children:e.jsx(r,{children:"Right-click me"})}},n={args:{menuItems:[{id:"panel-refresh",title:"Refresh Panel",onClickFunc:s()}],children:e.jsx("div",{style:{padding:24,border:"1px solid var(--color-system-05)"},children:e.jsx(o,{menuItems:i,children:e.jsx(r,{children:"Right-click me"})})})}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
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
menu, or the surrounding panel for the panel's.`,...n.parameters?.docs?.description}}};const h=["ControlWithMenu","NestedTargets"];export{t as ControlWithMenu,n as NestedTargets,h as __namedExportsOrder,m as default};
