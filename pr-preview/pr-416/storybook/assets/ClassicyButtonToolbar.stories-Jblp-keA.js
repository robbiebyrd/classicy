import{j as o,B as n,r as m,K as y}from"./iframe-CTmp4zvI.js";import{C as t,a as s}from"./ClassicyButtonToolbar-Bn3r44pV.js";import"./preload-helper-lAYhQTc8.js";const h={title:"Controls/ButtonToolbar",component:t,parameters:{docs:{description:{component:`A bar of buttons packed flush together, in groups with a divider between one
group and the next. Use it for a window's row of tool or command buttons,
normally \`ClassicyBevelButton\`s.

The dividers are drawn for you, between groups only.`}}}},e=()=>y("icons","system.info")??"",r={render:()=>o.jsx(t,{children:o.jsxs(s,{children:[o.jsx(n,{icon:e(),iconAlt:"Back"}),o.jsx(n,{icon:e(),iconAlt:"Forward"}),o.jsx(n,{icon:e(),iconAlt:"Stop"})]})})},i={render:()=>o.jsxs(t,{children:[o.jsxs(s,{children:[o.jsx(n,{icon:e(),iconAlt:"Back"}),o.jsx(n,{icon:e(),iconAlt:"Forward"})]}),o.jsxs(s,{children:[o.jsx(n,{icon:e(),iconAlt:"Zoom in"}),o.jsx(n,{icon:e(),iconAlt:"Zoom out"})]}),o.jsx(s,{children:o.jsx(n,{icon:e(),iconAlt:"Settings"})})]})},a={render:()=>o.jsxs(t,{children:[o.jsxs(s,{children:[o.jsx(n,{icon:e(),iconAlt:"New"}),o.jsx(n,{icon:e(),iconAlt:"Open"})]}),o.jsxs(s,{children:[o.jsx(n,{children:"Subscribe"}),o.jsx(n,{children:"Unsubscribe"})]})]})},b=["Left","Center","Right"],c={render:function(){const[p,B]=m.useState("Left");return o.jsxs(t,{children:[o.jsxs(s,{children:[o.jsx(n,{mode:"toggle",icon:e(),iconAlt:"Bold"}),o.jsx(n,{mode:"toggle",icon:e(),iconAlt:"Italic"})]}),o.jsx(s,{children:b.map(u=>o.jsx(n,{mode:"radio",icon:e(),iconAlt:u,on:p===u,onChangeFunc:()=>B(u)},u))})]})}},l={render:()=>o.jsx("div",{style:{display:"flex",flexDirection:"column",gap:"1rem"},children:["large","medium","small"].map(d=>o.jsxs(t,{size:d,children:[o.jsxs(s,{children:[o.jsx(n,{icon:e(),iconAlt:"Back"}),o.jsx(n,{icon:e(),iconAlt:"Forward"})]}),o.jsx(s,{children:o.jsx(n,{children:"Subscribe"})})]},d))})};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  render: () => <ClassicyButtonToolbar>
            <ClassicyButtonToolbarGroup>
                <ClassicyBevelButton icon={icon()} iconAlt="Back" />
                <ClassicyBevelButton icon={icon()} iconAlt="Forward" />
                <ClassicyBevelButton icon={icon()} iconAlt="Stop" />
            </ClassicyButtonToolbarGroup>
        </ClassicyButtonToolbar>
}`,...r.parameters?.docs?.source},description:{story:`One group of icon-only bevel buttons: squared by the toolbar, packed flush,
and no divider, since dividers only go between groups.`,...r.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  render: () => <ClassicyButtonToolbar>
            <ClassicyButtonToolbarGroup>
                <ClassicyBevelButton icon={icon()} iconAlt="Back" />
                <ClassicyBevelButton icon={icon()} iconAlt="Forward" />
            </ClassicyButtonToolbarGroup>
            <ClassicyButtonToolbarGroup>
                <ClassicyBevelButton icon={icon()} iconAlt="Zoom in" />
                <ClassicyBevelButton icon={icon()} iconAlt="Zoom out" />
            </ClassicyButtonToolbarGroup>
            <ClassicyButtonToolbarGroup>
                <ClassicyBevelButton icon={icon()} iconAlt="Settings" />
            </ClassicyButtonToolbarGroup>
        </ClassicyButtonToolbar>
}`,...i.parameters?.docs?.source},description:{story:`Three groups with dividers drawn automatically between them. Tab into the
toolbar once, then use the arrow keys (wrapping) and Home/End to move
between buttons across groups.`,...i.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: () => <ClassicyButtonToolbar>
            <ClassicyButtonToolbarGroup>
                <ClassicyBevelButton icon={icon()} iconAlt="New" />
                <ClassicyBevelButton icon={icon()} iconAlt="Open" />
            </ClassicyButtonToolbarGroup>
            <ClassicyButtonToolbarGroup>
                <ClassicyBevelButton>Subscribe</ClassicyBevelButton>
                <ClassicyBevelButton>Unsubscribe</ClassicyBevelButton>
            </ClassicyButtonToolbarGroup>
        </ClassicyButtonToolbar>
}`,...a.parameters?.docs?.source},description:{story:`Icon-only buttons go square inside a toolbar; buttons with a text label keep
their rectangular shape.`,...a.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  render: function Render() {
    const [alignment, setAlignment] = useState<(typeof alignments)[number]>("Left");
    return <ClassicyButtonToolbar>
                <ClassicyButtonToolbarGroup>
                    <ClassicyBevelButton mode="toggle" icon={icon()} iconAlt="Bold" />
                    <ClassicyBevelButton mode="toggle" icon={icon()} iconAlt="Italic" />
                </ClassicyButtonToolbarGroup>
                <ClassicyButtonToolbarGroup>
                    {alignments.map(label => <ClassicyBevelButton key={label} mode="radio" icon={icon()} iconAlt={label} on={alignment === label} onChangeFunc={() => setAlignment(label)} />)}
                </ClassicyButtonToolbarGroup>
            </ClassicyButtonToolbar>;
  }
}`,...c.parameters?.docs?.source},description:{story:'A toggle group (Bold/Italic) beside a radio group (alignment). A\n`mode="radio"` bevel button only ever turns itself on, and knows nothing of\nits siblings. So the group is driven by one shared state value wired to each\nbutton\'s `on`/`onChangeFunc`, just as an HTML radio group needs a shared\n`name`.',...c.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  render: () => <div style={{
    display: "flex",
    flexDirection: "column",
    gap: "1rem"
  }}>
            {(["large", "medium", "small"] as const).map(size => <ClassicyButtonToolbar key={size} size={size}>
                    <ClassicyButtonToolbarGroup>
                        <ClassicyBevelButton icon={icon()} iconAlt="Back" />
                        <ClassicyBevelButton icon={icon()} iconAlt="Forward" />
                    </ClassicyButtonToolbarGroup>
                    <ClassicyButtonToolbarGroup>
                        <ClassicyBevelButton>Subscribe</ClassicyBevelButton>
                    </ClassicyButtonToolbarGroup>
                </ClassicyButtonToolbar>)}
        </div>
}`,...l.parameters?.docs?.source},description:{story:"All three `size`s stacked for comparison. `large` is the default; `medium`\nand `small` scale every control in the toolbar as a unit.",...l.parameters?.docs?.description}}};const A=["SingleGroup","MultipleGroups","MixedIconAndText","ToggleAndRadioGroups","Sizes"];export{a as MixedIconAndText,i as MultipleGroups,r as SingleGroup,l as Sizes,c as ToggleAndRadioGroups,A as __namedExportsOrder,h as default};
