import{aN as r,j as t,d as n}from"./iframe-fHVVhFGk.js";import"./preload-helper-CPFsBEwK.js";const c={title:"Controls/Separator",component:r,parameters:{docs:{description:{component:'A thin line between two regions of a dialog. Use it in place of `<hr>`.\n\nIt runs across its container, or down a row of controls with\n`orientation="vertical"`.'}}}},e={args:{orientation:"horizontal"},decorators:[i=>t.jsxs("div",{style:{width:260,padding:16},children:[t.jsx("p",{style:{margin:0},children:"Section above the divider."}),t.jsx(i,{}),t.jsx("p",{style:{margin:0},children:"Section below the divider."})]})]},s={args:{orientation:"vertical"},decorators:[i=>t.jsxs("div",{style:{display:"flex",alignItems:"stretch",height:80,padding:16,gap:8},children:[t.jsx(n,{children:"Left"}),t.jsx(i,{}),t.jsx(n,{children:"Right"})]})]},o={render:()=>t.jsxs("div",{style:{width:260,padding:16},children:[t.jsxs("div",{style:{display:"flex",gap:8,marginBottom:8},children:[t.jsx(n,{children:"Cut"}),t.jsx(n,{children:"Copy"}),t.jsx(n,{children:"Paste"})]}),t.jsx(r,{}),t.jsxs("div",{style:{display:"flex",gap:8,marginTop:8},children:[t.jsx(n,{children:"Undo"}),t.jsx(n,{children:"Redo"})]})]})};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    orientation: "horizontal"
  },
  decorators: [Story => <div style={{
    width: 260,
    padding: 16
  }}>
                <p style={{
      margin: 0
    }}>Section above the divider.</p>
                <Story />
                <p style={{
      margin: 0
    }}>Section below the divider.</p>
            </div>]
}`,...e.parameters?.docs?.source},description:{story:"The default horizontal rule, spanning the width of its container between two blocks of content.",...e.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    orientation: "vertical"
  },
  decorators: [Story => <div style={{
    display: "flex",
    alignItems: "stretch",
    height: 80,
    padding: 16,
    gap: 8
  }}>
                <ClassicyButton>Left</ClassicyButton>
                <Story />
                <ClassicyButton>Right</ClassicyButton>
            </div>]
}`,...s.parameters?.docs?.source},description:{story:'`orientation="vertical"` stretches to the height of a flex row to divide side-by-side content.',...s.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  render: () => <div style={{
    width: 260,
    padding: 16
  }}>
            <div style={{
      display: "flex",
      gap: 8,
      marginBottom: 8
    }}>
                <ClassicyButton>Cut</ClassicyButton>
                <ClassicyButton>Copy</ClassicyButton>
                <ClassicyButton>Paste</ClassicyButton>
            </div>
            <ClassicySeparator />
            <div style={{
      display: "flex",
      gap: 8,
      marginTop: 8
    }}>
                <ClassicyButton>Undo</ClassicyButton>
                <ClassicyButton>Redo</ClassicyButton>
            </div>
        </div>
}`,...o.parameters?.docs?.source},description:{story:"Separating two rows of controls inside a dialog content region.",...o.parameters?.docs?.description}}};const l=["Horizontal","Vertical","BetweenControlRows"];export{o as BetweenControlRows,e as Horizontal,s as Vertical,l as __namedExportsOrder,c as default};
