import{j as e,d as o}from"./iframe-fHVVhFGk.js";import{C as n}from"./ClassicyWindowFrame-C89QLaS-.js";import"./preload-helper-CPFsBEwK.js";const d={title:"Desktop/WindowFrame",component:n,parameters:{docs:{description:{component:`A window's frame with nothing behind it: a title bar over a body, with no
boxes and no link to the window manager. Use it where a real window cannot
exist yet, such as a screen shown before the desktop starts.`}}}},t={render:()=>e.jsxs(n,{title:"9/11 in Realtime",width:560,children:[e.jsx("h1",{children:"About 9/11 in Realtime"}),e.jsx("p",{children:"A multimedia experiment for teachers. Press the button below to power on."}),e.jsx(o,{onClickFunc:()=>{},children:"POWER ON"})]})},r={render:()=>e.jsx(n,{width:360,children:e.jsx("p",{children:"A frame with no title."})})};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  render: () => <ClassicyWindowFrame title="9/11 in Realtime" width={560}>
            <h1>About 9/11 in Realtime</h1>
            <p>
                A multimedia experiment for teachers. Press the button below to power
                on.
            </p>
            <ClassicyButton onClickFunc={() => {}}>POWER ON</ClassicyButton>
        </ClassicyWindowFrame>
}`,...t.parameters?.docs?.source},description:{story:"The frame as a `preBootScreen` uses it: a titled, store-free window holding a\npower-on prompt. `width` caps the frame's width; narrower content stays\nnarrower.",...t.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  render: () => <ClassicyWindowFrame width={360}>
            <p>A frame with no title.</p>
        </ClassicyWindowFrame>
}`,...r.parameters?.docs?.source},description:{story:"Without a `title` the title bar is pinstripes only, with no title chip.",...r.parameters?.docs?.description}}};const c=["PowerOn","Untitled"];export{t as PowerOn,r as Untitled,c as __namedExportsOrder,d as default};
