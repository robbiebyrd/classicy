import{P as r,j as i}from"./iframe-CkZWCs5x.js";import"./preload-helper-CPFsBEwK.js";const{fn:e}=__STORYBOOK_MODULE_TEST__,a=[{id:"open",title:"Open",onClickFunc:e()},{id:"duplicate",title:"Duplicate",keyboardShortcut:"\u2318D",onClickFunc:e()},{id:"spacer"},{id:"info",title:"Get Info",onClickFunc:e()},{id:"trash",title:"Move To Trash",onClickFunc:e()}],u={title:"Controls/ContextualMenu",component:r,decorators:[s=>i.jsx("div",{style:{position:"relative",height:260},children:i.jsx(s,{})})],parameters:{docs:{description:{component:`A menu that opens at a point on the screen, already open. It is the surface
behind right-click menus and menu bar extension menus.

Most apps never use it directly. To give something a right-click menu, wrap
it in \`ClassicyContextualMenuTarget\`, or give its window or app a
\`contextMenu\`.`}}}},n={args:{name:"storybook_context",position:[16,16],menuItems:a,onClose:e()}},o={args:{name:"storybook_context_submenu",position:[16,16],menuItems:[{id:"open",title:"Open",onClickFunc:e()},{id:"label",title:"Label",menuChildren:[{id:"label-none",title:"None",checked:!0,onClickFunc:e()},{id:"label-hot",title:"Hot",checked:!1,onClickFunc:e()},{id:"label-cool",title:"Cool",checked:!1,onClickFunc:e()}]}],onClose:e()}},t={decorators:[s=>i.jsx(s,{})],args:{name:"storybook_context_bottom",position:[300,740],menuItems:a,onClose:e()}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    name: "storybook_context",
    position: [16, 16],
    menuItems: MENU_ITEMS,
    onClose: fn()
  }
}`,...n.parameters?.docs?.source},description:{story:"The bare menu at a fixed position, already open: it shows `menuItems` as\ngiven (no Help item is added at this level). Choosing an item or clicking\noutside calls `onClose`; the story keeps it mounted.",...n.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    name: "storybook_context_submenu",
    position: [16, 16],
    menuItems: [{
      id: "open",
      title: "Open",
      onClickFunc: fn()
    }, {
      id: "label",
      title: "Label",
      menuChildren: [{
        id: "label-none",
        title: "None",
        checked: true,
        onClickFunc: fn()
      }, {
        id: "label-hot",
        title: "Hot",
        checked: false,
        onClickFunc: fn()
      }, {
        id: "label-cool",
        title: "Cool",
        checked: false,
        onClickFunc: fn()
      }]
    }],
    onClose: fn()
  }
}`,...o.parameters?.docs?.source},description:{story:`A submenu inside a contextual menu. The HIG keeps contextual submenus to one
level; click "Label" to open it.`,...o.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  decorators: [Story => <Story />],
  args: {
    name: "storybook_context_bottom",
    position: [300, 740],
    menuItems: MENU_ITEMS,
    onClose: fn()
  }
}`,...t.parameters?.docs?.source},description:{story:`Opened near the bottom of the screen (a right-click low on the desktop):
the menu flips up above the point, and its scroll cap follows it there, so
all of its items show, with no scroll indicators.`,...t.parameters?.docs?.description}}};const d=["Default","WithSubmenu","NearBottom"];export{n as Default,t as NearBottom,o as WithSubmenu,d as __namedExportsOrder,u as default};
