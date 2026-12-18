import{aD as n,aE as d,j as e,r as p,d as c}from"./iframe-CP9IBOE-.js";import"./preload-helper-DSoylpxN.js";const h={title:"Controls/QuickTime",component:d,decorators:[o=>e.jsx("div",{style:{width:480},children:e.jsx(o,{})})],parameters:{docs:{description:{component:"A movie player: the picture, with a controller bar for play and pause,\nseeking, skipping, captions, volume and full screen. Use it in place of\n`<video>` or `<audio>`.\n\nIt is what the built-in Movie Player app shows in its window."}}}},r={args:{appId:"storybook.app",name:"Sample Movie",url:n,type:"video",controlsDocked:!0}},t={args:{appId:"storybook.app",name:"Sample Movie",url:n,type:"video",controlsDocked:!1}},u=()=>{const[o,l]=p.useState(!1),[s,i]=p.useState(.5);return e.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:8},children:[e.jsx(d,{appId:"storybook.app",name:"Sample Movie",url:n,type:"video",hideControls:!0,playing:o,onPlayingChange:l,volume:s,onVolumeChange:i}),e.jsxs("div",{style:{display:"flex",gap:8},children:[e.jsx(c,{onClickFunc:()=>l(!o),children:o?"Pause":"Play"}),e.jsx(c,{onClickFunc:()=>i(s>0?0:.5),children:s>0?"Mute":"Unmute"})]})]})},a={render:()=>e.jsx(u,{})};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    appId: "storybook.app",
    name: "Sample Movie",
    url: sampleMovie,
    type: "video",
    controlsDocked: true
  }
}`,...r.parameters?.docs?.source},description:{story:`The layout Movie Player uses: \`controlsDocked\` stacks the controller bar
beneath the picture in a flex column. The picture takes the room above, and
the bar sits flush at the player's bottom, full width, without overlapping
it.

Keyboard shortcuts are inactive here, because they only follow a focused
Movie Player window.`,...r.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    appId: "storybook.app",
    name: "Sample Movie",
    url: sampleMovie,
    type: "video",
    controlsDocked: false
  }
}`,...t.parameters?.docs?.source},description:{story:"With `controlsDocked` off, the controller bar flows directly beneath the\npicture: play/pause, seek bar and time, \xB110 s, volume pop-up, fullscreen.",...t.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: () => <ExternalTransport />
}`,...a.parameters?.docs?.source},description:{story:"Controlled playback with the built-in chrome hidden: `playing` and\n`volume` are owned by the parent and driven from ordinary buttons, the\npattern for a host that supplies its own transport (`hideControls` also\ndisables the keyboard shortcuts).",...a.parameters?.docs?.description}}};const v=["DockedControls","OverlayControls","ControlledPlayback"];export{a as ControlledPlayback,r as DockedControls,t as OverlayControls,v as __namedExportsOrder,h as default};
