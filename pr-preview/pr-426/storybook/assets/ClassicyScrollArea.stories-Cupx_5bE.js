import{aM as u,j as e,C as y,r as p,u as b}from"./iframe-BSs_eAaY.js";import{d as w,S}from"./helpers-8UAmvq5G.js";import"./preload-helper-CBJa-q90.js";const v={title:"Controls/ScrollArea",component:u,parameters:{...w,docs:{...w.docs,description:{component:`An area that scrolls, with Classicy's own scroll bars. Use it around content
taller or wider than the space it has.

The content scrolls as the browser scrolls it, so the wheel, the keyboard
and touch all work. Only the bars are drawn by the Appearance Package, each
in its own style.`}}}},f={margin:"0 0 4px",fontFamily:"var(--body-font), sans-serif",fontSize:"var(--body-font-size)"},a=({width:r,height:o})=>e.jsx("div",{style:{width:r,height:o,padding:8,boxSizing:"border-box",overflow:"hidden",whiteSpace:"nowrap",fontFamily:"var(--body-font), sans-serif",fontSize:"var(--body-font-size)"},children:Array.from({length:Math.floor(o/16)-1},(m,i)=>e.jsx("div",{children:`Line ${i+1}. `.repeat(6)},i))});function t({caption:r,middle:o=!1,...m}){const i=p.useRef(null);return p.useEffect(()=>{const s=i.current;!o||!s||(s.scrollTop=(s.scrollHeight-s.clientHeight)/2,s.scrollLeft=(s.scrollWidth-s.clientWidth)/2)},[o]),e.jsxs("div",{children:[e.jsx("p",{style:f,children:r}),e.jsx(u,{viewportRef:i,style:{width:200,height:120},...m})]})}const h=()=>e.jsx(S,{id:"storybook.app",name:"Storybook",children:e.jsx(y,{id:"scroll-areas",appId:"storybook.app",title:"Scroll Areas",initialSize:[470,340],initialPosition:[40,40],scrollable:!1,children:e.jsxs("div",{style:{display:"grid",gridTemplateColumns:"auto auto",gap:16,padding:12},children:[e.jsx(t,{caption:"Both bars, scrolled halfway",middle:!0,children:e.jsx(a,{width:420,height:320})}),e.jsx(t,{caption:"One bar",children:e.jsx(a,{width:180,height:320})}),e.jsx(t,{caption:"Fits",vertical:"always",horizontal:"always",children:e.jsx(a,{width:150,height:80})}),e.jsx(t,{caption:"Inactive",inactive:!0,middle:!0,children:e.jsx(a,{width:420,height:320})})]})})}),n={render:()=>e.jsx(h,{})};function g(){const r=b();return p.useEffect(()=>{r({type:"ClassicyDesktopSetSmartScrolling",smartScrolling:!1})},[r]),e.jsx(h,{})}const l={render:()=>e.jsx(g,{})},d={render:()=>e.jsx(S,{id:"storybook.app",name:"Storybook",children:e.jsx(y,{id:"small-scroll-bars",appId:"storybook.app",title:"Small Scroll Bars",initialSize:[470,180],initialPosition:[40,40],scrollable:!1,children:e.jsxs("div",{style:{display:"grid",gridTemplateColumns:"auto auto",gap:16,padding:12},children:[e.jsx(t,{caption:"Small bars",smallBars:!0,middle:!0,children:e.jsx(a,{width:420,height:320})}),e.jsx(t,{caption:"Normal bars",middle:!0,children:e.jsx(a,{width:420,height:320})})]})})})};function x(){const r=b();return p.useEffect(()=>{r({type:"ClassicyDesktopSetScrollArrows",arrows:"double"})},[r]),e.jsx(h,{})}const c={render:()=>e.jsx(x,{})};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  render: () => <States />
}`,...n.parameters?.docs?.source},description:{story:`Every state a package draws, in one window: both bars and their corner, one
bar alone, bars kept though the content fits, and the bars of a window
behind the active one.`,...n.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  render: () => <SplitArrowsScene />
}`,...l.parameters?.docs?.source},description:{story:`The same areas with Smart Scrolling off ("One at each end" in the
Appearance Manager's Themes tab): each bar's arrows split to its ends, as
the browser drew them.`,...l.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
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
}`,...d.parameters?.docs?.source},description:{story:"Small bars (`smallBars`) beside normal ones, both areas overflowing both\nways. A utility window's bars are small by default, with every area inside\nit, and any window sets its own with `scrollBarSize`. A package without\n`scrollBar.small` in its layout draws the bars it always drew, so there the\ntwo areas look the same.",...d.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  render: () => <DoubleArrowsScene />
}`,...c.parameters?.docs?.source},description:{story:"The same areas with a pair of arrows chosen for each end of a bar. Only a\npackage whose `scrollBar.arrows` lists `double` draws the pair, and none of\nthe three shipped packages does; each draws the first layout it has\ninstead, and the choice stays stored. So Platinum shows both arrows at one\nend, and System 7 and Windows 98 show one arrow at each end.",...c.parameters?.docs?.description}}};const C=["Default","SplitArrows","SmallBars","DoubleArrows"];export{n as Default,c as DoubleArrows,d as SmallBars,l as SplitArrows,C as __namedExportsOrder,v as default};
