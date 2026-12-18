import{G as c,r as i,j as s,B as d,w as u}from"./iframe-Dmw-YIHH.js";import"./preload-helper-D1xGrsru.js";const{fn:m}=__STORYBOOK_MODULE_TEST__,v=e=>{const[p,l]=i.useState(e.value);return i.useEffect(()=>l(e.value),[e.value]),s.jsx(c,{...e,value:p,onChange:o=>{e.onChange(o),l(o)}})},h=({children:e})=>s.jsx("div",{style:{display:"inline-block",border:"1px solid var(--color-black)",background:"var(--color-system-03)",boxShadow:"inset 1px 1px 0 0 var(--color-white)"},children:e}),S={title:"Controls/PopUpSlider",component:c,args:{ariaLabel:"Volume",value:60,onChange:m()},render:e=>s.jsx(h,{children:s.jsx(v,{...e})}),parameters:{docs:{description:{component:"A small vertical slider that a button pops up in place of a menu. Use it for\na quick adjustment, as the Control Strip's Sound module does for the volume.\n\nIt goes in a `ClassicyBevelButton`'s `popupContent`."}}}},t={},r={args:{ariaLabel:"Level",value:4,min:0,max:10,step:1}},a={args:{disabled:!0}},n={render:e=>{const[p,l]=i.useState(e.value);return s.jsx(d,{mode:"popup",popupArrow:"small",popupDirection:"vertical",popupAlign:"center","aria-label":"Volume",icon:p===0?u.system.controlStrip.soundOff:u.system.controlStrip.sound,popupContent:s.jsx(c,{...e,value:p,onChange:o=>{e.onChange(o),l(o)}})})}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source},description:{story:`The bare slider in a stand-in pop-up frame. Drag the thumb or click the
track; once focused, Up/Down step by one, Page Up/Down by ten and Home/End
jump to the ends.`,...t.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    ariaLabel: "Level",
    value: 4,
    min: 0,
    max: 10,
    step: 1
  }
}`,...r.parameters?.docs?.source},description:{story:"A coarser 0\u201310 scale: `step` snaps dragging and the arrow keys to whole steps.",...r.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    disabled: true
  }
}`,...a.parameters?.docs?.source},description:{story:"A disabled slider is dimmed, out of the tab order, and ignores the mouse.",...a.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  render: args => {
    const [level, setLevel] = useState(args.value);
    return <ClassicyBevelButton mode="popup" popupArrow="small" popupDirection="vertical" popupAlign="center" aria-label="Volume" icon={level === 0 ? ClassicyIcons.system.controlStrip.soundOff : ClassicyIcons.system.controlStrip.sound} popupContent={<ClassicyPopUpSlider {...args} value={level} onChange={next => {
      args.onChange(next);
      setLevel(next);
    }} />} />;
  }
}`,...n.parameters?.docs?.source},description:{story:"HIGOS8 Figure 2-16: the slider as a pop-up bevel button's `popupContent`,\nwhich is how the Control Strip's Sound module sets the system volume. Click\nthe speaker to open it; the speaker loses its waves at zero.",...n.parameters?.docs?.description}}};const b=["Standalone","CustomRange","Disabled","InBevelButton"];export{r as CustomRange,a as Disabled,n as InBevelButton,t as Standalone,b as __namedExportsOrder,S as default};
