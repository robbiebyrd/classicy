import{aB as o}from"./iframe-Dmw-YIHH.js";import"./preload-helper-D1xGrsru.js";const l={title:"Controls/ProgressBar",component:o,argTypes:{labelAlign:{control:"select",options:["left","center","right"]}},parameters:{docs:{description:{component:"A bar that shows how far a task has come. Use it in place of `<progress>`.\n\nA determinate bar fills as `value` nears `max`. An `indeterminate` bar\nanimates for work whose length is unknown, and `chasingArrows` shows a small\nspinning pair of arrows for work in the background."}}}},e={args:{value:59}},r={args:{indeterminate:!0}},a={args:{value:33,label:"Copying files\u2026"}},s={args:{value:33,label:"Copying files\u2026",labelAlign:"center"}},t={args:{chasingArrows:!0,label:"Connecting\u2026"}},n={args:{indeterminate:!0,autoSwitch:!0,value:45,label:"Downloading\u2026"}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    value: 59
  }
}`,...e.parameters?.docs?.source},description:{story:"A determinate bar 59% of the way through a task of known length.",...e.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    indeterminate: true
  }
}`,...r.parameters?.docs?.source},description:{story:"The striped barber-pole bar, for work whose length is not yet known.",...r.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    value: 33,
    label: "Copying files\u2026"
  }
}`,...a.parameters?.docs?.source},description:{story:"A status label above the bar, as in a Finder copy window.",...a.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    value: 33,
    label: "Copying files\u2026",
    labelAlign: "center"
  }
}`,...s.parameters?.docs?.source},description:{story:'`labelAlign="center"` centers the label over the bar.',...s.parameters?.docs?.description}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    chasingArrows: true,
    label: "Connecting\u2026"
  }
}`,...t.parameters?.docs?.source},description:{story:"`chasingArrows` replaces the bar with the small spinning arrows used for background work.",...t.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    indeterminate: true,
    autoSwitch: true,
    value: 45,
    label: "Downloading\u2026"
  }
}`,...n.parameters?.docs?.source},description:{story:"`autoSwitch`: the `indeterminate` flag stays set, but a known `value` flips\nit to a filling determinate bar. This is the HIG's switch once a task's\nscope is known.",...n.parameters?.docs?.description}}};const p=["Determinate","Indeterminate","WithLabel","CenteredLabel","ChasingArrows","AutoSwitchToDeterminate"];export{n as AutoSwitchToDeterminate,s as CenteredLabel,t as ChasingArrows,e as Determinate,r as Indeterminate,a as WithLabel,p as __namedExportsOrder,l as default};
