import{ap as a,j as n}from"./iframe-CCwaHi7y.js";import"./preload-helper-PPVm8Dsz.js";const d={title:"Controls/Kbd",component:a,parameters:{docs:{description:{component:`A keyboard shortcut or a key, written as the system writes it. Use it in
place of \`<kbd>\`, which it renders.

Give \`shortcut\` in any common spelling ("Cmd+Shift+S", "\u2318N") and it is put
in the standard order. Platinum and System 7 show the modifier glyphs
(\u2303\u2325\u21E7\u2318); in running text, Windows 98 spells the keys out, as in
Ctrl+Shift+S.`}}}},e={args:{shortcut:"Cmd+Shift+S"},decorators:[o=>n.jsxs("p",{style:{margin:0},children:["Save a copy with ",n.jsx(o,{}),"."]})]},r={args:{shortcut:"Ctrl+Opt+Cmd+P",variant:"keycaps"}},s={args:{variant:"keycaps",children:"Esc"}},t={render:()=>n.jsxs("div",{style:{display:"flex",justifyContent:"space-between",width:180},children:[n.jsx("span",{children:"Save As\u2026"}),n.jsx(a,{shortcut:"Cmd+Shift+S"})]})};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    shortcut: "Cmd+Shift+S"
  },
  decorators: [Story => <p style={{
    margin: 0
  }}>
                Save a copy with <Story />.
            </p>]
}`,...e.parameters?.docs?.source},description:{story:'The default `inline` variant inside running text: "Cmd+Shift+S" is\nnormalized to the glyph run \u21E7\u2318S.',...e.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    shortcut: "Ctrl+Opt+Cmd+P",
    variant: "keycaps"
  }
}`,...r.parameters?.docs?.source},description:{story:'`variant="keycaps"` draws one raised key cap per key, in canonical \u2303\u2325\u21E7\u2318 order.',...r.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    variant: "keycaps",
    children: "Esc"
  }
}`,...s.parameters?.docs?.source},description:{story:"A key with no chord passed as `children` (no `shortcut`), rendered verbatim.",...s.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  render: () => <div style={{
    display: "flex",
    justifyContent: "space-between",
    width: 180
  }}>
            <span>Save As\u2026</span>
            <ClassicyKbd shortcut="Cmd+Shift+S" />
        </div>
}`,...t.parameters?.docs?.source},description:{story:"The menu-item form: the same component `ClassicyMenu` renders for\n`keyboardShortcut` entries, right-aligned beside the command name.",...t.parameters?.docs?.description}}};const p=["Inline","Keycaps","BareKey","InAMenuRow"];export{s as BareKey,t as InAMenuRow,e as Inline,r as Keycaps,p as __namedExportsOrder,d as default};
