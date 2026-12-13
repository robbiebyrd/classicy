import{af as n,j as r}from"./iframe-CkZWCs5x.js";import{a as i,C as c}from"./ClassicyAppearanceProbe-Dh8-05hm.js";import{b as l}from"./helpers-CIPE0OUC.js";import{m as d}from"./mirrored-CLPLMRC1.js";import"./preload-helper-CPFsBEwK.js";const g={title:"Controls/Disclosure",component:n,parameters:{docs:{description:{component:`A section that opens and closes under a labeled header. Use it in place of
\`<details>\` and \`<summary>\`, to keep optional detail out of the way in a
dialog.

It starts closed. A click on the header, or Enter or Space while it has the
focus, opens it.`}}}},e={args:{label:"Advanced Options",children:r.jsx("p",{children:"Hidden details revealed on disclosure."})}},s={args:{label:"Show details",labelPosition:"left",children:r.jsx("p",{children:"Details revealed on disclosure."})}},a={args:e.args,render:t=>r.jsx(c,{children:r.jsx(n,{...t})}),parameters:i()},o={...e,parameters:d,render:t=>r.jsx(l,{title:"Disclosure",size:[360,180],children:r.jsx(n,{...t})})};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    label: "Advanced Options",
    children: <p>Hidden details revealed on disclosure.</p>
  }
}`,...e.parameters?.docs?.source},description:{story:`A labeled section, closed at first. Click the header (or focus it and press
Enter/Space, or \u2318\u2192 / \u2318\u2190) to reveal and hide the content.`,...e.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    label: "Show details",
    labelPosition: "left",
    children: <p>Details revealed on disclosure.</p>
  }
}`,...s.parameters?.docs?.source},description:{story:'`labelPosition="left"` puts the header text before the triangle.',...s.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: Default.args,
  render: (args: ComponentProps<typeof ClassicyDisclosure>) => <ClassicyAppearanceProbe>
            <ClassicyDisclosure {...args} />
        </ClassicyAppearanceProbe>,
  parameters: appearanceHooksParameters()
}`,...a.parameters?.docs?.source},description:{story:"The Appearance Package hook surface, under the Storybook probe package:\nevery root `decorate()` reaches is outlined (green while pressed), and every\nevent the component emits is logged in the Actions panel.",...a.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  ...Default,
  parameters: mirroredParameters,
  render: args => <StoryWindow title="Disclosure" size={[360, 180]}>
            <ClassicyDisclosure {...args} />
        </StoryWindow>
}`,...o.parameters?.docs?.source},description:{story:"`Default`, in a window, under the Storybook-only `mirrored` Appearance\nPackage: the label before the triangle by CSS `order` alone, with no\n`labelPosition` prop.",...o.parameters?.docs?.description}}};const b=["Default","LabelOnLeft","AppearanceHooks","Mirrored"];export{a as AppearanceHooks,e as Default,s as LabelOnLeft,o as Mirrored,b as __namedExportsOrder,g as default};
