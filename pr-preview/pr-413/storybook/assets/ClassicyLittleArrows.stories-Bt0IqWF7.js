import{at as o,r as p,j as s}from"./iframe-CkZWCs5x.js";import"./preload-helper-CPFsBEwK.js";const{fn:u}=__STORYBOOK_MODULE_TEST__,v={title:"Controls/LittleArrows",component:o,args:{onStep:u()},parameters:{docs:{description:{component:`A stacked pair of up and down arrows that steps a value shown beside them. A
click steps once, and holding an arrow repeats.

\`ClassicySpinner\` and the date and time pickers are built on it. Use it
directly to step a value of your own.`}}}},e={},r={args:{disabled:!0}},t={render:a=>{const[i,c]=p.useState(5);return s.jsxs("div",{className:"classicyLittleArrowsGroup",children:[s.jsx("span",{style:{minWidth:24,textAlign:"right"},children:i}),s.jsx(o,{...a,upLabel:"Increase value",downLabel:"Decrease value",onStep:(n,l)=>{a.onStep(n,l),c(d=>Math.min(99,Math.max(0,d+n)))}})]})}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:"{}",...e.parameters?.docs?.source},description:{story:"The bare arrow pair. Press an arrow to fire `onStep` once, then repeatedly while held.",...e.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    disabled: true
  }
}`,...r.parameters?.docs?.source},description:{story:"Both arrows natively disabled: they leave the tab order and `onStep` never fires.",...r.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  render: args => {
    const [value, setValue] = useState(5);
    return <div className="classicyLittleArrowsGroup">
                <span style={{
        minWidth: 24,
        textAlign: "right"
      }}>{value}</span>
                <ClassicyLittleArrows {...args} upLabel="Increase value" downLabel="Decrease value" onStep={(direction, heldMs) => {
        args.onStep(direction, heldMs);
        setValue(v => Math.min(99, Math.max(0, v + direction)));
      }} />
            </div>;
  }
}`,...t.parameters?.docs?.source},description:{story:"The HIG pairs little arrows with the content they change (p.35). Wrapping\nboth in `classicyLittleArrowsGroup` gives the standard spacing; click to step\nby one, or hold to repeat. The value (clamped to 0\u201399) lives in the caller.",...t.parameters?.docs?.description}}};const w=["Default","Disabled","WithValue"];export{e as Default,r as Disabled,t as WithValue,w as __namedExportsOrder,v as default};
