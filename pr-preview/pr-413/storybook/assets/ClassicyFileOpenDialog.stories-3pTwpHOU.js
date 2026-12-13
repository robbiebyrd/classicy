import{ai as i,j as t}from"./iframe-fHVVhFGk.js";import{d as r,S as m}from"./helpers-CoUQa8CP.js";import"./preload-helper-CPFsBEwK.js";const{fn:l}=__STORYBOOK_MODULE_TEST__,a="storybook.app",d={id:"demo",label:"Demo Volume",list:async e=>e.length===0?[{id:"folder",name:"Folder",kind:"folder"},{id:"movie",name:"movie.mov",kind:"file",fileType:"video"},{id:"song",name:"song.mp3",kind:"file",fileType:"audio"}]:[{id:"nested",name:"nested.pdf",kind:"file",fileType:"pdf"}]},p={id:"documents",label:"Documents",list:async()=>[{id:"letter",name:"Letter",kind:"file",fileType:"text_file"},{id:"notes",name:"Notes",kind:"file",fileType:"text_file"}]},c={id:"server",label:"File Server",list:async e=>{if(e.length===0)return[{id:"shared",name:"Shared",kind:"folder"},{id:"readme",name:"Read Me",kind:"file",fileType:"text_file"}];throw new Error("The server is not responding.")}},g={title:"Dialogs/FileOpenDialog",component:i,parameters:{...r,docs:{...r.docs,description:{component:`The Open dialog: a modal window for choosing one or more files from the
Classicy file system. Use it when an app opens documents.

For files on the person's own computer, use \`ClassicyFileInput\`.`}}},args:{appId:a,open:!0,onOpenFunc:l(),onCancelFunc:l()},render:e=>t.jsx(m,{id:a,name:"Storybook",children:t.jsx(i,{...e})})},o={args:{id:"story-file-open",volumes:[d],selectionMode:"multi",fileTypeFilters:[{label:"All Items",types:null},{label:"Movies",types:["video"]}]}},s={args:{id:"story-file-open-single",volumes:[p,d]}},n={args:{id:"story-file-open-error",volumes:[c]}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    id: "story-file-open",
    volumes: [demoVolume],
    selectionMode: "multi",
    fileTypeFilters: [{
      label: "All Items",
      types: null
    }, {
      label: "Movies",
      types: ["video"]
    }]
  }
}`,...o.parameters?.docs?.source},description:{story:'Multi-selection with a Show filter. Choose "Movies" to dim everything but\n`video` files; Command-click toggles files and Shift-click extends within a\nfolder. Expand Folder to load its contents lazily.',...o.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    id: "story-file-open-single",
    volumes: [documentsVolume, demoVolume]
  }
}`,...s.parameters?.docs?.source},description:{story:`Single selection (the default) across two volumes: the Volume pop-up
switches between them. Double-click a file, or select it and press Return,
to open it.`,...s.parameters?.docs?.description}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    id: "story-file-open-error",
    volumes: [flakyVolume]
  }
}`,...n.parameters?.docs?.source},description:{story:'A volume whose `list()` rejects: expanding Shared shows "Couldn\'t open this\nfolder" with a Retry button instead of failing silently.',...n.parameters?.docs?.description}}};const h=["Default","SingleSelectionTwoVolumes","FolderLoadError"];export{o as Default,n as FolderLoadError,s as SingleSelectionTwoVolumes,h as __namedExportsOrder,g as default};
