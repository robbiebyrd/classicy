import{aM as m,j as e,C as w,r as c,u as S}from"./iframe-BPkcYs-E.js";import{d as h,S as y}from"./helpers-CiwhW2hQ.js";import"./preload-helper-lYVji2nR.js";const A={title:"Controls/ScrollArea",component:m,parameters:{...h,docs:{...h.docs,description:{component:`An area that scrolls, with Classicy's own scroll bars. Use it around content
taller or wider than the space it has.

The content scrolls as the browser scrolls it, so the wheel, the keyboard
and touch all work. Only the bars are drawn by the Appearance Package, each
in its own style.`}}}},u={margin:"0 0 4px",fontFamily:"var(--body-font), sans-serif",fontSize:"var(--body-font-size)"},s=({width:a,height:o})=>e.jsx("div",{style:{width:a,height:o,padding:8,boxSizing:"border-box",overflow:"hidden",whiteSpace:"nowrap",fontFamily:"var(--body-font), sans-serif",fontSize:"var(--body-font-size)"},children:Array.from({length:Math.floor(o/16)-1},(p,i)=>e.jsx("div",{children:`Line ${i+1}. `.repeat(6)},i))});function t({caption:a,middle:o=!1,...p}){const i=c.useRef(null);return c.useEffect(()=>{const r=i.current;!o||!r||(r.scrollTop=(r.scrollHeight-r.clientHeight)/2,r.scrollLeft=(r.scrollWidth-r.clientWidth)/2)},[o]),e.jsxs("div",{children:[e.jsx("p",{style:u,children:a}),e.jsx(m,{viewportRef:i,style:{width:200,height:120},...p})]})}const b=()=>e.jsx(y,{id:"storybook.app",name:"Storybook",children:e.jsx(w,{id:"scroll-areas",appId:"storybook.app",title:"Scroll Areas",initialSize:[470,340],initialPosition:[40,40],scrollable:!1,children:e.jsxs("div",{style:{display:"grid",gridTemplateColumns:"auto auto",gap:16,padding:12},children:[e.jsx(t,{caption:"Both bars, scrolled halfway",middle:!0,children:e.jsx(s,{width:420,height:320})}),e.jsx(t,{caption:"One bar",children:e.jsx(s,{width:180,height:320})}),e.jsx(t,{caption:"Fits",vertical:"always",horizontal:"always",children:e.jsx(s,{width:150,height:80})}),e.jsx(t,{caption:"Inactive",inactive:!0,middle:!0,children:e.jsx(s,{width:420,height:320})})]})})}),n={render:()=>e.jsx(b,{})};function f(){const a=S();return c.useEffect(()=>{a({type:"ClassicyDesktopSetSmartScrolling",smartScrolling:!1})},[a]),e.jsx(b,{})}const l={render:()=>e.jsx(f,{})},d={render:()=>e.jsx(y,{id:"storybook.app",name:"Storybook",children:e.jsx(w,{id:"small-scroll-bars",appId:"storybook.app",title:"Small Scroll Bars",initialSize:[470,180],initialPosition:[40,40],scrollable:!1,children:e.jsxs("div",{style:{display:"grid",gridTemplateColumns:"auto auto",gap:16,padding:12},children:[e.jsx(t,{caption:"Small bars",smallBars:!0,middle:!0,children:e.jsx(s,{width:420,height:320})}),e.jsx(t,{caption:"Normal bars",middle:!0,children:e.jsx(s,{width:420,height:320})})]})})})};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  render: () => <States />
}`,...n.parameters?.docs?.source},description:{story:`Every state a package draws, in one window: both bars and their corner, one
bar alone, bars kept though the content fits, and the bars of a window
behind the active one.`,...n.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  render: () => <SplitArrowsScene />
}`,...l.parameters?.docs?.source},description:{story:`The same areas with Smart Scrolling off (the Appearance Manager's Themes
tab): each bar's arrows split to its ends, as the browser drew them.`,...l.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="small-scroll-bars" appId="storybook.app" title="Small Scroll Bars" initialSize={[470, 180]} initialPosition={[40, 40]} scrollable={false}>
                <div style={{
        display: "grid",
        gridTemplateColumns: "auto auto",
        gap: 16,
        padding: 12
      }}>
                    <Area caption="Small bars" smallBars middle>
                        <Sheet width={420} height={320} />
                    </Area>
                    <Area caption="Normal bars" middle>
                        <Sheet width={420} height={320} />
                    </Area>
                </div>
            </ClassicyWindow>
        </StoryApp>
}`,...d.parameters?.docs?.source},description:{story:"Small bars (`smallBars`) beside normal ones, both areas overflowing both\nways. A utility window's bars are small by default, with every area inside\nit, and any window sets its own with `scrollBarSize`. A package without\n`scrollBar.small` in its layout draws the bars it always drew, so there the\ntwo areas look the same.",...d.parameters?.docs?.description}}};const v=["Default","SplitArrows","SmallBars"];export{n as Default,d as SmallBars,l as SplitArrows,v as __namedExportsOrder,A as default};
