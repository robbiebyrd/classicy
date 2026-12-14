import{r as b,j as l,B as R,bI as I,K as E}from"./iframe-kCBbEI2y.js";import"./preload-helper-DSoylpxN.js";const P='[role="radio"]',i=({options:r,value:n,onChangeFunc:a,label:s,disabled:f=!1,bevelWidth:S,className:A,style:x})=>{const g=b.useRef(null),t=r.map((e,o)=>f||e.disabled?-1:o).filter(e=>e>=0),u=r.findIndex(e=>e.value===n),C=t.includes(u)?u:t[0]??-1;b.useLayoutEffect(()=>{g.current?.querySelectorAll(P)?.forEach((o,v)=>{o.tabIndex=v===C?0:-1})});const T=e=>{const o=r[e];!o||f||o.disabled||o.value!==n&&a?.(o.value)},O=e=>{if(e.altKey||e.ctrlKey||e.metaKey||t.length===0)return;const o=Array.from(g.current?.querySelectorAll(P)??[]),v=o.indexOf(document.activeElement),k=t.includes(v)?v:t.includes(u)?u:C,B=t.indexOf(k),y=t.length;let c;switch(e.key){case"ArrowRight":case"ArrowDown":c=t[(B+1)%y];break;case"ArrowLeft":case"ArrowUp":c=t[(B-1+y)%y];break;case"Home":c=t[0];break;case"End":c=t[y-1];break;default:return}e.preventDefault(),T(c),o[c]?.focus()};return l.jsx("div",{ref:g,className:I("classicyButtonBar",A),style:x,role:"radiogroup","aria-label":s,"aria-disabled":f||void 0,onKeyDown:O,children:r.map((e,o)=>l.jsx(R,{mode:"radio",on:o===u,controlled:!0,disabled:f||e.disabled,icon:e.icon,iconAlt:e.iconAlt,bevelWidth:S,onChangeFunc:()=>T(o),children:e.label},e.value))})};i.__docgenInfo={description:`A row of bevel buttons of which exactly one is pressed: a radio group drawn
as buttons, as the Browser's Settings window chooses its protocol. Each
button is a \`ClassicyBevelButton\` in \`mode="radio"\`, drawn by the active
Appearance Package (pushed in while chosen).

The bar is controlled: it shows \`value\` as chosen and reports a click (or
an arrow key) through \`onChangeFunc\`; the caller stores the value.

Keyboard (the ARIA radio group pattern): the bar is one Tab stop, the
chosen button (else the first enabled one); Right and Down choose the next
enabled choice, Left and Up the previous, wrapping, and Home and End the
first and last, each moving the focus with the choice. A key held with
Alt, Control or Command is left to the browser.

The bar keeps its own Tab stop, so it is not for a \`ClassicyButtonToolbar\`
(which sets every button's): there, use radio \`ClassicyBevelButton\`s.

\`\`\`tsx
<ClassicyButtonBar
    label="Protocol"
    options={[{ value: "http:", label: "HTTP" }, { value: "https:", label: "HTTPS" }]}
    value={protocol}
    onChangeFunc={setProtocol}
/>
\`\`\``,methods:[],displayName:"ClassicyButtonBar",props:{options:{required:!0,tsType:{name:"unknown"},description:"The choices, in order."},value:{required:!1,tsType:{name:"V"},description:"The chosen value. `undefined` (or a value no option has) chooses none."},onChangeFunc:{required:!1,tsType:{name:"signature",type:"function",raw:"(value: V) => void",signature:{arguments:[{type:{name:"V"},name:"value"}],return:{name:"void"}}},description:"Called with the newly chosen value, only when the choice changes."},label:{required:!0,tsType:{name:"string"},description:"The group's accessible name (`aria-label`)."},disabled:{required:!1,tsType:{name:"boolean"},description:"Dims every button and refuses every choice.",defaultValue:{value:"false",computed:!1}},bevelWidth:{required:!1,tsType:{name:"ClassicyBevelWidth"},description:"Bevel width of every button (`ClassicyBevelButton`'s `bevelWidth`)."},className:{required:!1,tsType:{name:"string"},description:"Extra class names, merged onto the root element after the component's own."},style:{required:!1,tsType:{name:"CSSProperties"},description:"Inline style, merged onto the root element after the component's own."}}};const j={title:"Controls/ButtonBar",component:i,parameters:{docs:{description:{component:`A row of buttons of which exactly one is pressed: a radio group drawn as
buttons. Use it for a choice among a few options that deserve more room than
a pop-up menu gives, such as a protocol or a view.

The bar does not keep the choice itself. It shows \`value\` as chosen, and
reports a click or an arrow key through \`onChangeFunc\`.`}}}},w=[{value:"http:",label:"HTTP"},{value:"https:",label:"HTTPS"},{value:"ws:",label:"WS"},{value:"wss:",label:"WSS"}],d={render:function(){const[n,a]=b.useState("wss:");return l.jsx(i,{label:"Protocol",options:w,value:n,onChangeFunc:a})}},p={render:()=>l.jsx(i,{label:"Protocol",options:w,value:"https:",disabled:!0})},h={render:function(){const[n,a]=b.useState("http:");return l.jsx(i,{label:"Protocol",options:w.map(s=>s.value==="ws:"?{...s,disabled:!0}:s),value:n,onChangeFunc:a})}},F=()=>E("icons","system.info")??"",m={render:function(){const[n,a]=b.useState("left");return l.jsx(i,{label:"Alignment",options:["left","center","right"].map(s=>({value:s,icon:F(),iconAlt:s})),value:n,onChangeFunc:a})}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  render: function Render() {
    const [protocol, setProtocol] = useState<Protocol>("wss:");
    return <ClassicyButtonBar label="Protocol" options={PROTOCOLS} value={protocol} onChangeFunc={setProtocol} />;
  }
}`,...d.parameters?.docs?.source},description:{story:`The Browser's Settings window's protocol choice: one button pressed at a
time. Click a button, or focus the bar and use the arrow keys.`,...d.parameters?.docs?.description}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  render: () => <ClassicyButtonBar label="Protocol" options={PROTOCOLS} value="https:" disabled />
}`,...p.parameters?.docs?.source},description:{story:"The whole bar dimmed, its choice still shown.",...p.parameters?.docs?.description}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  render: function Render() {
    const [protocol, setProtocol] = useState<Protocol>("http:");
    return <ClassicyButtonBar label="Protocol" options={PROTOCOLS.map(opt => opt.value === "ws:" ? {
      ...opt,
      disabled: true
    } : opt)} value={protocol} onChangeFunc={setProtocol} />;
  }
}`,...h.parameters?.docs?.source},description:{story:"One choice dimmed: the arrow keys pass over it.",...h.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  render: function Render() {
    const [align, setAlign] = useState("left");
    return <ClassicyButtonBar label="Alignment" options={["left", "center", "right"].map(value => ({
      value,
      icon: icon(),
      iconAlt: value
    }))} value={align} onChangeFunc={setAlign} />;
  }
}`,...m.parameters?.docs?.source},description:{story:"Icon-only choices, each named by its `iconAlt`.",...m.parameters?.docs?.description}}};const L=["Protocols","Disabled","OneChoiceDisabled","Icons"];export{p as Disabled,m as Icons,h as OneChoiceDisabled,d as Protocols,L as __namedExportsOrder,j as default};
