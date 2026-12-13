import{aZ as l,a_ as m,j as c,a$ as u}from"./iframe-CCwaHi7y.js";import"./preload-helper-PPVm8Dsz.js";const g=({saverId:t,config:d})=>{const i=m(t);if(!i)return c.jsxs("p",{children:["No screen saver is registered as \u201C",t,"\u201D."]});const p=i.component;return c.jsx("div",{role:"presentation",style:{position:"relative",width:480,height:300,overflow:"hidden",background:i.transparentBackground?"var(--desktop-background-color, #6666cc)":"var(--color-black, #000)"},children:c.jsx(p,{config:u(i,d)})})},f={title:"Extensions/ScreenSaver",component:g,argTypes:{saverId:{control:"select",options:l().map(t=>t.id)}},parameters:{docs:{description:{component:`The screen saver: after a few minutes without input it covers the desktop
with a moving picture, and any key or click wakes it. The person picks a
saver, the delay and its options in the Screen Saver control panel, and the
Control Strip module offers Sleep Now and an on/off switch. These stories
show the savers Platinum ships, in a box in place of the full-screen
overlay.

\`ScreenSaver.app\` is an extension \`ClassicyDesktop\` mounts automatically. It
starts after \`timeoutMinutes\` (default 5) of real-world inactivity (wall
clock, independent of the Date & Time virtual clock), and the waking
keystroke or click is swallowed. Apps can dispatch
\`ClassicyAppScreenSaverActivate\`, \`\u2026SetSaver { saverId }\`, \`\u2026SetTimeout {
minutes }\`, \`\u2026SetEnabled { enabled }\` and \`\u2026SetConfig { saverId, config }\`.

Savers are plain components registered at module scope with
\`registerClassicyScreenSaver({ id, name, component, configSchema?,
defaultConfig?, configComponent?, transparentBackground? })\`; re-registering
an id replaces it. The savers here are ported from
bryanbraun/after-dark-css. The real overlay also pauses animation for
reduced-motion users.`}}}},e={args:{saverId:"bouncing-ball",config:{balls:5}}},s={args:{saverId:"flying-toasters",config:{toasters:12,toast:6}}},r={args:{saverId:"fish"}},a={args:{saverId:"messages",config:{text:"BACK IN FIVE MINUTES",speedSeconds:8}}},n={args:{saverId:"warp"}},o={args:{saverId:"spotlight"}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    saverId: "bouncing-ball",
    config: {
      balls: 5
    }
  }
}`,...e.parameters?.docs?.source},description:{story:"The default saver (`bouncing-ball`). Its `balls` option (1\u201312, default 3)\nis edited through a custom `configComponent`: the reference example for\nsaver authors.",...e.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    saverId: "flying-toasters",
    config: {
      toasters: 12,
      toast: 6
    }
  }
}`,...s.parameters?.docs?.source},description:{story:"After Dark's best-known saver. `toasters` (1\u201337) and `toast` (0\u201312) come\nfrom its zod `configSchema`, so the control panel derives the options form.",...s.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    saverId: "fish"
  }
}`,...r.parameters?.docs?.source},description:{story:"An aquarium of sprite fish over a sea floor; `fish` sets how many (1\u201316).",...r.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    saverId: "messages",
    config: {
      text: "BACK IN FIVE MINUTES",
      speedSeconds: 8
    }
  }
}`,...a.parameters?.docs?.source},description:{story:"A marquee crawling across the screen. `text` and `speedSeconds` are a\nstring and a number in the schema, so the derived form shows an input and\na spinner.",...a.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    saverId: "warp"
  }
}`,...n.parameters?.docs?.source},description:{story:"A starfield flying toward the viewer; `layers` (3\u20139) sets the density.",...n.parameters?.docs?.description}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    saverId: "spotlight"
  }
}`,...o.parameters?.docs?.source},description:{story:"A `transparentBackground` saver: the overlay skips its black fill so the\nlive desktop shows through the moving spotlight. Here a flat color stands\nin for the desktop.",...o.parameters?.docs?.description}}};const S=["BouncingBall","FlyingToasters","Fish","Messages","Warp","Spotlight"];export{e as BouncingBall,r as Fish,s as FlyingToasters,a as Messages,o as Spotlight,n as Warp,S as __namedExportsOrder,f as default};
