import{j as e,r as g,g as S,h as f,i as T,k as y,l as k,u as A}from"./iframe-CkZWCs5x.js";import{d as h,S as x}from"./helpers-CIPE0OUC.js";import"./preload-helper-CPFsBEwK.js";const P={title:"Desktop/Application Switcher",parameters:{...h,docs:{...h.docs,description:{component:`The Application Switcher (Mac OS 8.5), which the desktop mounts: drag past
the bottom of the Application menu and let go to tear it off into this
palette; click a button to switch, Option-click to switch and hide the
application in front. The zoom box shows or hides the names, Option-click
on it switches the icon size, Option-Shift-click the orientation.
Control-\` switches to the next application, Control-Shift-\` to the
previous one.`}}}},O=["Notes","Calendar"],m=["Address Book","Calendar","Graphing Calculator","Mail","Notes","Scrapbook","Stickies"],t=({options:u,apps:w=O,restores:d=!1})=>{const p=A(),l=JSON.stringify(u??{});return g.useEffect(()=>{if(d&&S.getState().System.Manager.Applications.apps[f]?.data?.paletteOpen===!0)return;const o=window.setTimeout(()=>{p({type:T,showNames:!0,iconSize:"small",orientation:"vertical",...JSON.parse(l)}),p({type:y,position:[420,120]})},300);return()=>{window.clearTimeout(o),p({type:k})}},[p,l,d]),e.jsx(e.Fragment,{children:w.map(o=>e.jsx(x,{id:`storybook.${o.toLowerCase().replace(/\s+/g,"-")}.app`,name:o},o))})},s={render:()=>e.jsx(t,{})},r={render:()=>e.jsx(t,{options:{showNames:!1}})},a={render:()=>e.jsx(t,{options:{showNames:!1,iconSize:"large"}})},n={render:()=>e.jsx(t,{options:{iconSize:"large",orientation:"horizontal"}})},i={render:()=>e.jsx(t,{options:{iconSize:"large"},apps:m})},c={parameters:{classicy:{desktop:!0,persistence:!0}},render:()=>e.jsx(t,{options:{iconSize:"large"},apps:m,restores:!0})};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  render: () => <Torn />
}`,...s.parameters?.docs?.source},description:{story:"The palette as it tears off: names and small icons, down a column.",...s.parameters?.docs?.description}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  render: () => <Torn options={{
    showNames: false
  }} />
}`,...r.parameters?.docs?.source},description:{story:"The zoom box clicked: icons alone.",...r.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: () => <Torn options={{
    showNames: false,
    iconSize: "large"
  }} />
}`,...a.parameters?.docs?.source},description:{story:"Option-click on the zoom box: large icons.",...a.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  render: () => <Torn options={{
    iconSize: "large",
    orientation: "horizontal"
  }} />
}`,...n.parameters?.docs?.source},description:{story:"Option-Shift-click on the zoom box: across, the drag bar down the side.",...n.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  render: () => <Torn options={{
    iconSize: "large"
  }} apps={MANY} />
}`,...i.parameters?.docs?.source},description:{story:`More applications than a short or narrow desktop holds in one line: the
palette wraps into another column (another row, across), by what the
desktop can hold. \`bin/check-app-switcher-palette.ts\` checks the count,
and that it settles, in a browser.`,...i.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  parameters: {
    classicy: {
      desktop: true,
      persistence: true
    }
  },
  render: () => <Torn options={{
    iconSize: "large"
  }} apps={MANY} restores />
}`,...c.parameters?.docs?.source},description:{story:`\`ManyApplications\` on a page that keeps its desktop state across a reload,
as a host's page does (\`parameters.classicy.persistence\`). This is the one
story that saves its state.

The palette is torn off, with the story's options, whenever the page shows
it closed (a first visit, or a reload after its close box closed it). Once
it is open, a reload tears nothing off and draws it from its saved window
record, where it was left, with its saved options.

That record exists a render before the desktop's floating layer draws the
palette's list, which is what the count waits for (integration review G
round 2, F1). \`bin/check-app-switcher-palette.ts\` reloads it twice.`,...c.parameters?.docs?.description}}};const b=["Palette","IconsOnly","LargeIcons","Horizontal","ManyApplications","Persisted"];export{n as Horizontal,r as IconsOnly,a as LargeIcons,i as ManyApplications,s as Palette,c as Persisted,b as __namedExportsOrder,P as default};
