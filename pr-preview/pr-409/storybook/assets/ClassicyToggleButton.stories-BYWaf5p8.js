import{r as d,j as i,d as w}from"./iframe-D4ZBtDSw.js";import"./preload-helper-D1xGrsru.js";const l=d.forwardRef(({pressed:e,onChangeFunc:c,onClickFunc:u,disabled:s=!1,...f},b)=>{const[p,m]=d.useState(e??!1),h=d.useRef(p);d.useEffect(()=>{h.current=e??!1,m(e??!1)},[e]);const C=y=>{if(u?.(y),s)return;const g=!h.current;h.current=g,m(g),c?.(g)};return i.jsx(w,{...f,ref:b,disabled:s,depressed:p,"aria-pressed":p,onClickFunc:C})});l.displayName="ClassicyToggleButton";l.__docgenInfo={description:'A push button that latches: one click holds it down, the next releases it\n(issue #359). It is `ClassicyButton` with its `depressed` prop driven by\nthe latched state, so it draws each package\'s pressed push button\n(`.classicyButton.pressed`) and sounds, tracks and passes props through as\n`ClassicyButton` does. `aria-pressed` is `true` while latched and `false`\nwhile released. A disabled button does not toggle.\n\n`onClickFunc` still gets the click event; `onChangeFunc` gets the new\nvalue. For the bevel look use `ClassicyBevelButton mode="toggle"`.\n\n```tsx\n<ClassicyToggleButton pressed={bold} onChangeFunc={setBold}>\n    Bold\n</ClassicyToggleButton>\n```',methods:[],displayName:"ClassicyToggleButton",props:{pressed:{required:!1,tsType:{name:"boolean"},description:"Latched (held down) or released. Seeds the button's own state and\nre-syncs it whenever the prop changes; clicks still toggle it locally,\nas `ClassicyCheckbox`'s `checked` does. Defaults to `false`."},onChangeFunc:{required:!1,tsType:{name:"signature",type:"function",raw:"(pressed: boolean) => void",signature:{arguments:[{type:{name:"boolean"},name:"pressed"}],return:{name:"void"}}},description:"Called with the new value each time a click latches or releases it."},disabled:{defaultValue:{value:"false",computed:!1},required:!1}}};const{fn:k}=__STORYBOOK_MODULE_TEST__,v={title:"Controls/ToggleButton",component:l,args:{children:"Bold",onChangeFunc:k()},parameters:{docs:{description:{component:`A push button that stays down: one click presses it in, and the next
releases it. Use it for a mode that is on or off.

While it is on, it is drawn as the package's pressed push button.`}}}},t={},n={args:{pressed:!0}},a={args:{disabled:!0,children:"Disabled"}},r={args:{disabled:!0,pressed:!0,children:"Disabled"}},o={render:e=>{const[c,u]=d.useState(!1);return i.jsxs("div",{children:[i.jsx(l,{...e,pressed:c,onChangeFunc:s=>{u(s),e.onChangeFunc?.(s)}}),i.jsx("span",{children:c?"On":"Off"})]})}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:"{}",...t.parameters?.docs?.source},description:{story:"Released (off): a click latches it down, a second click releases it.",...t.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    pressed: true
  }
}`,...n.parameters?.docs?.source},description:{story:"Latched (on): drawn as the package's pressed push button.",...n.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    disabled: true,
    children: "Disabled"
  }
}`,...a.parameters?.docs?.source},description:{story:"Disabled: dimmed, and clicks do not toggle it.",...a.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    disabled: true,
    pressed: true,
    children: "Disabled"
  }
}`,...r.parameters?.docs?.source},description:{story:"Disabled while latched.",...r.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  render: args => {
    const [on, setOn] = useState(false);
    return <div>
                <ClassicyToggleButton {...args} pressed={on} onChangeFunc={next => {
        setOn(next);
        args.onChangeFunc?.(next);
      }} />
                <span>{on ? "On" : "Off"}</span>
            </div>;
  }
}`,...o.parameters?.docs?.source},description:{story:"Controlled: the parent holds the value and shows it beside the button.",...o.parameters?.docs?.description}}};const D=["Default","Pressed","Disabled","DisabledPressed","Controlled"];export{o as Controlled,t as Default,a as Disabled,r as DisabledPressed,n as Pressed,D as __namedExportsOrder,v as default};
