import{v as o,j as e,C as i,w as r,r as d,x as g}from"./iframe-CTmp4zvI.js";import{a as b,C as k}from"./ClassicyAppearanceProbe-BbsZLpRH.js";import{d as u,S as p}from"./helpers-DBYTPRX7.js";import"./preload-helper-lAYhQTc8.js";const j={title:"Dialogs/Assistant",component:o,parameters:{...u,docs:{...u.docs,description:{component:`A paged assistant: a window that walks a person through a task one page at a
time. The page's title is at the top, and a pager and up to three buttons
are at the bottom. Use it for setup and other step-by-step tasks.

A package may page with buttons in place of the pager: Windows 98 draws
Back and Next, as its wizards do.`}}}},t={render:()=>e.jsx(p,{id:"storybook.app",name:"Storybook",children:e.jsx(i,{id:"about-help",appId:"storybook.app",title:"",initialSize:[420,220],initialPosition:["center","center"],resizable:!1,zoomable:!1,children:e.jsx(o,{pages:[{title:"About Help",content:e.jsxs("div",{children:[e.jsx("p",{children:"The Help menu includes:"}),e.jsxs("ul",{children:[e.jsx("li",{children:"Balloons\u2014to help you identify items on the screen."}),e.jsx("li",{children:"Help\u2014to guide you step-by-step through tasks."})]}),e.jsx("p",{children:"- End -"})]})}]})})})},s={render:()=>e.jsx(h,{})};function h(){return e.jsx(p,{id:"storybook.app",name:"Storybook",children:e.jsx(i,{id:"setup",appId:"storybook.app",title:"Mac OS Setup Assistant",initialSize:[560,420],initialPosition:["center","center"],resizable:!0,zoomable:!0,children:e.jsx(o,{buttons:[{title:"Cancel",onClick:()=>{}}],pages:[{title:"Introduction",accessoryIcon:r.applications.setupAssistant.setupAssistant,accessoryIconSize:"lg",content:e.jsxs("div",{children:[e.jsx("p",{children:"Welcome to the Mac OS Setup Assistant!"}),e.jsx("p",{children:"Based on your answers to a few questions, this assistant makes some basic settings on your computer and sets it up so that you can print documents and share files over a local network."}),e.jsx("p",{children:"This assistant starts with some questions about yourself, where you are, and how you plan to use your computer."}),e.jsx("p",{children:"Click the right arrow to continue."})]})},{title:"Regional Preferences",accessoryIcon:r.applications.setupAssistant.setupAssistant,accessoryIconSize:"lg",content:e.jsx("p",{children:"Choose your keyboard layout and time zone here."})},{title:"Conclusion",accessoryIcon:r.applications.setupAssistant.setupAssistant,accessoryIconSize:"lg",content:e.jsx("p",{children:"You're all set. Click Done to finish."}),buttons:[{title:"Done",onClick:()=>{}}]}]})})})}const A=()=>{const[c,m]=d.useState(0),[l,y]=d.useState(!1);return e.jsx(p,{id:"storybook.app",name:"Storybook",children:e.jsx(i,{id:"gated",appId:"storybook.app",title:`Installer \u2014 step ${c+1} of 2`,initialSize:[440,260],initialPosition:["center","center"],children:e.jsx(o,{page:c,onPageChange:m,pages:[{title:"License",content:e.jsx(g,{id:"assistant-agree",label:"I agree to the license",checked:l,onClickFunc:y}),canAdvance:()=>l},{title:"Install",content:e.jsx("p",{children:"Ready to install."})}]})})})},a={render:()=>e.jsx(A,{})},n={render:()=>e.jsx(k,{children:e.jsx(h,{})}),parameters:b("600px")};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  render: () => <StoryApp id="storybook.app" name="Storybook">
            <ClassicyWindow id="about-help" appId="storybook.app" title="" initialSize={[420, 220]} initialPosition={["center", "center"]} resizable={false} zoomable={false}>
                <ClassicyAssistant pages={[{
        title: "About Help",
        content: <div>
                                    <p>The Help menu includes:</p>
                                    <ul>
                                        <li>Balloons\u2014to help you identify items on the screen.</li>
                                        <li>Help\u2014to guide you step-by-step through tasks.</li>
                                    </ul>
                                    <p>- End -</p>
                                </div>
      }]} />
            </ClassicyWindow>
        </StoryApp>
}`,...t.parameters?.docs?.source},description:{story:`A compact single-page assistant in a small, non-resizable, untitled window.
It has no icons, and with one page both pager arrows are disabled.

This is a sizing and geometry reference only. The real "About Balloon Help\u2026"
window is \`AppleGuideWindow\` (Extensions/AppleGuide), opened from the
desktop's Help menu.`,...t.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  render: () => <SetupAssistantStory />
}`,...s.parameters?.docs?.source},description:{story:`The full "Mac OS Setup Assistant": a titled document window, a large
(\`"lg"\`) accessory icon overflowing the header, and an assistant-wide
Cancel button that the last page replaces with its own Done button. Page
with the arrows or, with focus inside, the \u2190 / \u2192 keys.`,...s.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: () => <GatedAssistant />
}`,...a.parameters?.docs?.source},description:{story:"Controlled paging with a gate: the parent owns `page` through `onPageChange`\n(here echoed in the window title). The first page's `canAdvance` refuses to\nmove on, and plays the error sound, until the checkbox is ticked.",...a.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  render: () => <ClassicyAppearanceProbe>
            <SetupAssistantStory />
        </ClassicyAppearanceProbe>,
  parameters: appearanceHooksParameters("600px")
}`,...n.parameters?.docs?.source},description:{story:`The Appearance Package hook surface, under the Storybook probe package:
every root \`decorate()\` reaches is outlined (green while pressed), and every
event the component emits is logged in the Actions panel.

Uses the paged \`SetupAssistant\`: the single-page layout reference has no
page to change to.

It renders a fixed tree and takes no args.`,...n.parameters?.docs?.description}}};const C=["CompactAssistantLayoutReference","SetupAssistant","ControlledWithGate","AppearanceHooks"];export{n as AppearanceHooks,t as CompactAssistantLayoutReference,a as ControlledWithGate,s as SetupAssistant,C as __namedExportsOrder,j as default};
