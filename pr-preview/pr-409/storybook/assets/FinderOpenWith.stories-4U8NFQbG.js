import{j as t,n as p,o as c,r as l,p as d,q as h,u as m}from"./iframe-Dmw-YIHH.js";import{d as o}from"./helpers-CtthtpQ2.js";import"./preload-helper-D1xGrsru.js";const b={title:"Desktop/Finder/Easy Open",parameters:{...o,docs:{...o.docs,description:{component:`What the Finder shows when a person opens a document that no application is
registered for: a dialog offering the applications that can open it.

This is Easy Open, which Platinum and System 7 use. Windows 98 shows its
Open With dialog instead.`}}}},a="Macintosh HD:Documents:Apple Menu Options Prefs",r=()=>{const n=m();return l.useEffect(()=>{const i=new d;i.writeFile(a,"prefs",{_type:h.File,_creator:"Storybook"}),n({type:"ClassicyAppFinderOpenFile",file:i.resolve(a),path:a})},[n]),null},e={render:()=>t.jsx(r,{})},s={parameters:{classicy:{desktop:!1},layout:"fullscreen"},render:()=>t.jsx("div",{style:{height:"100vh"},children:t.jsx(p,{disableSimpleText:!0,disablePDFViewer:!0,disableMoviePlayer:!0,disablePictureViewer:!0,disableHyperCard:!0,disableWebViewer:!0,disableCalculator:!0,children:t.jsx(c,{controlStrip:!1,children:t.jsx(r,{})})})})};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
system font, and OK.`,...s.parameters?.docs?.description}}};const w=["Dialog","NoApplication"];export{e as Dialog,s as NoApplication,w as __namedExportsOrder,b as default};
