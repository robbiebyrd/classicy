import{F as m,j as n,r as i,m as u,u as h}from"./iframe-CCwaHi7y.js";import{d as a}from"./helpers-Dwq9M94P.js";import"./preload-helper-PPVm8Dsz.js";const{fn:F}=__STORYBOOK_MODULE_TEST__,O={title:"Desktop/FindFile",component:m,parameters:{...a,docs:{...a.docs,description:{component:`Find File: the app that searches the desktop's file system. A person opens
it from the Finder's File menu, and searches by name, kind, dates, size,
label and more. Under Windows 98 the same app is Find: All Files, opened
from the Start menu.

An app adds its own content to the search with \`registerClassicyFindSource\`.`}}}},c=()=>{const r=h();return i.useEffect(()=>{r({type:"ClassicyAppFindFileShowFind"})},[r]),null},e={render:()=>n.jsx(c,{})},S=["Mercury","Venus","Earth","Mars","Jupiter","Saturn"],f=()=>(i.useEffect(()=>u({id:"storybook-planets",name:"Planets",search:(r,{signal:o})=>new Promise((d,p)=>{const l=setTimeout(()=>d(S.filter(t=>t.toLowerCase().includes(r.trim().toLowerCase())).map(t=>({name:t,kind:"planet",open:F().mockName(`open ${t}`)}))),300);o.addEventListener("abort",()=>{clearTimeout(l),p(o.reason)})})}),[]),n.jsx(c,{})),s={render:()=>n.jsx(f,{})};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  render: () => <OpenFindFile />
}`,...e.parameters?.docs?.source},description:{story:`Find File, Mac OS 8.1's: "Find items [on local disks] whose [name]
[contains] [\u2026]". Type part of a name (try "read") and press Return: Items
Found lists what matched, with the path pane under it.

More Choices adds a row (size, kind, label, dates, version, comments, lock,
folder attribute, file type, creator; Option-click the first pop-up for
visibility and name/icon lock). Open Item (\u2325O) opens a result as the Finder
would; Open Enclosing Folder (\u2325E) shows it selected in its Finder window.

(The decorator's desktop mounts Find File; this story only opens it.)`,...e.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  render: () => <WithSource />
}`,...s.parameters?.docs?.source},description:{story:`With a search source registered (\`registerClassicyFindSource\`), Find File
gains Sherlock's Search Internet tab (Mac OS 8.5): type words (try "ur"),
leave the channel on, and press Search. A new search, or Stop, aborts the
one running.`,...s.parameters?.docs?.description}}};const E=["Default","WithSearchSource"];export{e as Default,s as WithSearchSource,E as __namedExportsOrder,O as default};
