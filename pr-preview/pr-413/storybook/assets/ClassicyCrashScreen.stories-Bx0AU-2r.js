import{a0 as t,j as e,r as i,d as h}from"./iframe-CkZWCs5x.js";import"./preload-helper-CPFsBEwK.js";const m={title:"System/CrashScreen",component:t,parameters:{layout:"fullscreen",docs:{description:{component:`What the desktop shows when something in it throws an error it cannot
recover from: the package's crash screen. That is the Sad Mac under Platinum
and System 7, and the fatal-exception screen under Windows 98. A click or a
key press reloads the page.

It is an error boundary, so wrap it around anything that must not take the
page down with it.`}}}},a=()=>{throw new Error("Storybook demo crash \u2014 this error is intentional.")},r={render:()=>e.jsx(t,{children:e.jsx(a,{})})},s={render:()=>e.jsx(t,{children:e.jsx("p",{children:"Everything is fine. The crash screen only appears on an error."})})},d=()=>{const[o,c]=i.useState(!1);return e.jsxs(e.Fragment,{children:[o&&e.jsx(a,{}),e.jsx(h,{onClickFunc:()=>c(!0),children:"Crash the System"})]})},n={render:()=>e.jsx(t,{children:e.jsx(d,{})})};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  render: () => <ClassicyCrashScreen>
            <Bomb />
        </ClassicyCrashScreen>
}`,...r.parameters?.docs?.source},description:{story:`A child that throws on render, so the boundary shows the crash screen at
once.
Clicking it or pressing any key reloads the iframe.

In dev mode React logs the caught error to the console and Vite may flash an
overlay. Dismiss it; the built static Storybook shows only the crash
screen.`,...r.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  render: () => <ClassicyCrashScreen>
            <p>Everything is fine. The crash screen only appears on an error.</p>
        </ClassicyCrashScreen>
}`,...s.parameters?.docs?.source},description:{story:`Nothing throws, so the boundary is invisible: its children render as-is and
key presses do not reload the page.`,...s.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  render: () => <ClassicyCrashScreen>
            <CrashButton />
        </ClassicyCrashScreen>
}`,...n.parameters?.docs?.source},description:{story:`A crash triggered after mount: the button sets state that renders a
throwing child, and the boundary swaps the tree for the crash screen. (Throwing
directly inside the click handler would not be caught: error boundaries
only catch render and lifecycle errors.)`,...n.parameters?.docs?.description}}};const y=["Crashed","Healthy","CrashOnDemand"];export{n as CrashOnDemand,r as Crashed,s as Healthy,y as __namedExportsOrder,m as default};
