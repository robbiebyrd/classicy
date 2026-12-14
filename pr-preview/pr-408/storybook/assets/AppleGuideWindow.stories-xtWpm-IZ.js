import{b as p,c as r,j as e,C as c,d,e as l,u as h,f as m}from"./iframe-kCBbEI2y.js";import{d as i,S as u}from"./helpers-Bh89bYju.js";import"./preload-helper-DSoylpxN.js";const a="storybook-make-alias";m({id:a,title:"How do I make an alias?",pages:[e.jsx("p",{children:"In the Finder, click the item you want to make an alias of."},"1"),e.jsx("p",{children:"Choose Make Alias from the File menu."},"2"),e.jsx("p",{children:"Drag the alias to wherever you want it. Its name is shown in italics."},"3")]});const I={title:"Extensions/AppleGuide",component:r,parameters:{...i,docs:{...i.docs,description:{component:`Apple Guide: step-by-step help in a small window of its own, opened from the
Help menu. A topic has a title and one or more pages, turned with the arrows
at the bottom. Windows 98 shows the same topics in its own Help window
(Appearance/Windows 98/Help).

An app adds its own topics with \`registerAppleGuideTopic\`, and opens one by
dispatching \`APPLE_GUIDE_SHOW_TOPIC_EVENT\`.`}}}},o={args:{topicId:p}},t={args:{topicId:a}},g=()=>{const n=h();return e.jsx(u,{id:"storybook.app",name:"Storybook",children:e.jsx(c,{id:"apple-guide-launcher",appId:"storybook.app",title:"Help Launcher",initialSize:[260,0],initialPosition:[40,60],scrollable:!1,children:e.jsx(d,{onClickFunc:()=>n({type:l,topicId:a}),children:"Show Help Topic"})})})},s={args:{topicId:a},render:()=>e.jsx(g,{})};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    topicId: ABOUT_BALLOON_HELP_TOPIC_ID
  }
}`,...o.parameters?.docs?.source},description:{story:`The built-in "About Balloon Help\u2026" topic the desktop's Help menu opens: the
canonical About Help implementation (an Apple Guide topic, not the generic
paged wizard in Dialogs/Assistant). One page, so both arrows are
disabled and the page ends with "- End -".`,...o.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    topicId: STORY_TOPIC_ID
  }
}`,...t.parameters?.docs?.source},description:{story:"A three-page topic registered with `registerAppleGuideTopic`. The header\nkeeps the topic title on every page; the arrows page through it, and the\npage index is stored in the AppManager store.",...t.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    topicId: STORY_TOPIC_ID
  },
  render: () => <ShowTopicLauncher />
}`,...s.parameters?.docs?.source},description:{story:"The recommended way to open a topic: dispatch `APPLE_GUIDE_SHOW_TOPIC_EVENT`\nwith its `topicId`, and the desktop's AppleGuide extension renders and\nfocuses the window. Showing an open topic again re-focuses it at page 1.",...s.parameters?.docs?.description}}};const _=["AboutBalloonHelp","MultiPageTopic","ShowTopicByDispatch"];export{o as AboutBalloonHelp,t as MultiPageTopic,s as ShowTopicByDispatch,_ as __namedExportsOrder,I as default};
