import{j as t,n as o,o as p,r as l,p as c,q as d,u}from"./iframe-BUInxseL.js";import{d as m}from"./helpers-aT952hm4.js";import"./preload-helper-PPVm8Dsz.js";const b={title:"Desktop/Finder/Easy Open",parameters:m},a="Macintosh HD:Documents:Apple Menu Options Prefs",i=()=>{const r=u();return l.useEffect(()=>{const n=new c;n.writeFile(a,"prefs",{_type:d.File,_creator:"Storybook"}),r({type:"ClassicyAppFinderOpenFile",file:n.resolve(a),path:a})},[r]),null},e={render:()=>t.jsx(i,{})},s={parameters:{classicy:{desktop:!1},layout:"fullscreen"},render:()=>t.jsx("div",{style:{height:"100vh"},children:t.jsx(o,{disableSimpleText:!0,disablePDFViewer:!0,disableMoviePlayer:!0,disablePictureViewer:!0,disableHyperCard:!0,disableWebViewer:!0,disableCalculator:!0,children:t.jsx(p,{controlStrip:!1,children:t.jsx(i,{})})})})};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  render: () => <OpenDocument />
}`,...e.parameters?.docs?.source},description:{story:`Mac OS Easy Open's dialog, as Mac OS 8.1 shows it for a document no
application opens (Apple Menu Options Prefs): the caution icon, its two
paragraphs, the applications that open documents, the dimmed "Show only
recommended choices", Cancel and Open. Under Platinum the box is 8.1's
437 x 278 (\`bin/check-list-geometry.ts\` measures it). Choose an
application and Open: the next document of that kind opens in it at once.`,...e.parameters?.docs?.description}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  parameters: {
    classicy: {
      desktop: false
    },
    layout: "fullscreen"
  },
  render: () => <div style={{
    height: "100vh"
  }}>
            <ClassicyAppManagerProvider disableSimpleText disablePDFViewer disableMoviePlayer disablePictureViewer disableHyperCard disableWebViewer disableCalculator>
                <ClassicyDesktop controlStrip={false}>
                    <OpenDocument />
                </ClassicyDesktop>
            </ClassicyAppManagerProvider>
        </div>
}`,...s.parameters?.docs?.source},description:{story:`With no application to offer (every bundled one off this desktop), Easy
Open's own stop alert, as Mac OS 8.1 with Easy Open on shows it: the white
box (380 wide under Platinum), the stop sign, both paragraphs in the
system font, and OK.`,...s.parameters?.docs?.description}}};const O=["Dialog","NoApplication"];export{e as Dialog,s as NoApplication,O as __namedExportsOrder,b as default};
