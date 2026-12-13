import{r as a,bW as B,bX as _,bT as N,j as e,bY as S,w as R,bZ as L,bI as q,ab as P,bh as I,P as U,bJ as F,z as H,b_ as K,K as W}from"./iframe-CCwaHi7y.js";import{d as Y}from"./helpers-Dwq9M94P.js";import"./preload-helper-PPVm8Dsz.js";const z=({title:o,menuItems:r,onActivate:c,onCloseMenu:l,children:i})=>{const m=a.useRef(null),{showContextMenu:k}=F(),w=o!==void 0&&o.trim()!=="",{handlers:n,balloon:h}=H(m,{content:o??"",delay:K},{force:!0}),x=t=>{n.onMouseLeave(),t.button===0&&t.preventDefault()},d=()=>{w&&n.onMouseEnter()},y=t=>{t.preventDefault(),n.onMouseLeave(),l(),!(!r||r.length===0)&&k(r,[t.clientX,t.clientY],{helpItem:!1,keyboard:!0})};return e.jsxs(e.Fragment,{children:[e.jsx("button",{ref:m,type:"button",className:"classicyDesktopMenuExtensionTrigger","aria-label":o,"aria-describedby":n["aria-describedby"],onClick:c,onMouseDown:x,onMouseEnter:d,onMouseLeave:n.onMouseLeave,onContextMenu:y,children:i}),h]})},g=({id:o,order:r=0,icon:c,title:l,menuItems:i,onClick:m,children:k,className:w,style:n})=>{const[h,x]=a.useState(null),d=a.useRef(null),[y,t]=a.useState(!1);B(y,d);const[C,T]=a.useState({left:0,bottom:0,right:0}),M=!!i&&i.length>0,s=_()?.fixed===!0;a.useEffect(()=>{s&&t(!1)},[s]);const v=N(),A=v.menuBar.placement,f=v.taskbar!==void 0;a.useEffect(()=>{x(document.getElementById("classicyDesktopMenuExtensions"))},[A,f]);const E=()=>{if(!s){if(M){const b=d.current?.getBoundingClientRect();b&&T({left:b.left,bottom:b.bottom,right:b.right}),t(!0)}m?.()}};if(!h)return null;const D=f?e.jsx(S,{src:c??R.system.files.application,alt:"",draggable:!1}):k??(c?e.jsx(S,{src:c,alt:l??"",dimmed:s}):null),j=e.jsx("li",{ref:d,className:q("classicyMenuItem","classicyDesktopMenuExtension",P({disabled:s}),w),style:{order:r,...n},onMouseDown:L,children:f?e.jsx(z,{title:l,menuItems:M?i:void 0,onActivate:E,onCloseMenu:()=>t(!1),children:D}):e.jsx("button",{type:"button",className:"classicyDesktopMenuExtensionTrigger","aria-label":l,disabled:s,onClick:E,children:D})}),O=document.getElementById("classicyDesktop")??document.body;return e.jsxs(e.Fragment,{children:[I.createPortal(j,h),y&&M&&!s&&I.createPortal(e.jsx(U,{name:`menubar-ext-${o}`,menuItems:i,position:[C.left,C.bottom],flipLeftTo:C.right,onClose:()=>t(!1),...f?{keyboard:!0}:{}}),O)]})};g.__docgenInfo={description:`Adds an item to the right-hand side of the menu bar, to the left of the
clock \u2014 the place for an app's status icon or account menu. Use it instead of
a raw \`<menu>\` for menu-bar items.

Render it anywhere inside a \`ClassicyDesktop\` (typically inside your
\`ClassicyApp\`): it portals into the menu bar's \`#classicyDesktopMenuExtensions\`
region, and renders nothing when that region is not in the document \u2014 as
under an Appearance Package whose \`layout.menuBar.placement\` is \`"window"\`,
which draws no screen bar. Under a package whose layout declares
\`taskbar\` (the Windows 95/98 shell) the region is the taskbar's status
area's, beside the notification icons, so the item is a tray icon there.
It looks the region up again whenever the package layout's placement or
its taskbar's presence changes, so it reappears when the bar or the
taskbar does; a bar forced to \`placement="screen"\` under a
window-placement package is not re-queried. The item
is a real \`<button>\`, so Enter and Space activate it. With \`menuItems\`, a
click drops a Platinum menu below the item, which closes on a selection or a
click outside. The menu hangs from the item's left side, or, where that
would pass the desktop's right edge, with its right side under the item's
right side, as a menu bar title's pull-down does; one still too wide is
pinned inside the desktop. Under a fixed modal (an alert, or a dialog the
user cannot move) the item is dimmed and does nothing, as the Apple and
Application menus are (Mac OS 8.1; HIGOS7 1995 p. 191); under a movable
one it stays, as the system's Keyboard menu does (p. 187).

In the taskbar's status area it hangs from the
item's bottom too, and so, kept to the menu bounds, which end at the
taskbar's band, it is pinned upward above the taskbar; there it takes the
arrow keys and never times out, and the item is a status indicator (WIG
Ch.10 "Status Notification", pp.212\u2013213): its \`title\` is a tooltip after
500 ms whatever Balloon Help says, put away by a press, button 2 opens
its menu at the pointer (nothing without one), and a pointer press takes
no focus.

\`\`\`tsx
<ClassicyMenuBarExtension id="myapp_menu" order={1} title={appName} menuItems={items}>
  <img src={appIcon} alt={appName} />
</ClassicyMenuBarExtension>
\`\`\``,methods:[],displayName:"ClassicyMenuBarExtension",props:{id:{required:!0,tsType:{name:"string"},description:"Unique id; also names the item's dropdown menu."},order:{required:!1,tsType:{name:"number"},description:"CSS flex `order` among the menu bar's extension items. Defaults to `0`.",defaultValue:{value:"0",computed:!1}},icon:{required:!1,tsType:{name:"string"},description:"Icon drawn in the menu bar when no `children` are given. In the\ntaskbar's status area (`layout.taskbar`) it is always the item's\ncontent, at 16 px: the active package's generic application icon\nstands in for it when none is given."},title:{required:!1,tsType:{name:"string"},description:`Accessible name of the item's button (and the icon's alt text). In the
taskbar's status area, its tooltip too, and never drawn as text.`},menuItems:{required:!1,tsType:{name:"Array",elements:[{name:"ClassicyMenuItem"}],raw:"ClassicyMenuItem[]"},description:"Menu dropped down below the item when it is clicked."},onClick:{required:!1,tsType:{name:"signature",type:"function",raw:"() => void",signature:{arguments:[],return:{name:"void"}}},description:"Called on every click, whether or not the item has a menu."},children:{required:!1,tsType:{name:"ReactNode"},description:"Custom item content, drawn instead of `icon`; not drawn in the\ntaskbar's status area, which shows an icon alone (WIG Ch.10 p.211)."},className:{required:!1,tsType:{name:"string"},description:"Extra class names, merged onto the item's `<li>` after the component's own."},style:{required:!1,tsType:{name:"CSSProperties"},description:"Inline style, merged onto the item's `<li>` after the component's own (`order`)."}}};const{fn:G}=__STORYBOOK_MODULE_TEST__,Z={title:"Desktop/MenuBar/Extension",component:g,parameters:{docs:{description:{component:`An item at the right-hand side of the menu bar, beside the clock: the place
for an app's status icon or account menu. Render it anywhere inside the
desktop.

Under a package with a taskbar, such as Windows 98, the item is an icon in
the taskbar's status area.`}}}},u={render:()=>e.jsxs("div",{id:"classicyDesktop",style:{position:"relative",minHeight:200},children:[e.jsx("div",{style:{background:"var(--color-black)",height:"var(--window-control-size)",display:"flex",justifyContent:"flex-end"},children:e.jsx("ul",{id:"classicyDesktopMenuExtensions",className:"classicyDesktopMenuExtensions",style:{display:"flex",margin:0,padding:0,listStyle:"none"}})}),e.jsx(g,{id:"user",order:10,icon:W("icons","system.network.userDirectory"),title:"Account",menuItems:[{id:"account",title:"Account\u2026",onClickFunc:()=>{}},{id:"logout",title:"Log Out\u2026",onClickFunc:()=>{}}]})]})},p={parameters:Y,render:()=>e.jsx(g,{id:"status",title:"Status",onClick:G(),children:e.jsx("span",{style:{padding:"0 4px"},children:"Online"})})};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  render: () => <div id="classicyDesktop" style={{
    position: "relative",
    minHeight: 200
  }}>
            <div style={{
      background: "var(--color-black)",
      height: "var(--window-control-size)",
      display: "flex",
      justifyContent: "flex-end"
    }}>
                <ul id="classicyDesktopMenuExtensions" className="classicyDesktopMenuExtensions" style={{
        display: "flex",
        margin: 0,
        padding: 0,
        listStyle: "none"
      }} />
            </div>
            <ClassicyMenuBarExtension id="user" order={10} icon={resolveClassicyAsset("icons", "system.network.userDirectory")} title="Account" menuItems={[{
      id: "account",
      title: "Account\u2026",
      onClickFunc: () => {}
    }, {
      id: "logout",
      title: "Log Out\u2026",
      onClickFunc: () => {}
    }]} />
        </div>
}`,...u.parameters?.docs?.source},description:{story:"An icon item with a dropdown menu, in a stand-in menu bar strip (the story\nsupplies the `#classicyDesktopMenuExtensions` region and `#classicyDesktop`\nthe component portals into). Click the icon to drop the menu below it.",...u.parameters?.docs?.description}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  parameters: desktopParameters,
  render: () => <ClassicyMenuBarExtension id="status" title="Status" onClick={fn()}>
            <span style={{
      padding: "0 4px"
    }}>Online</span>
        </ClassicyMenuBarExtension>
}`,...p.parameters?.docs?.source},description:{story:"On a real desktop, the item lands in the menu bar to the left of the clock.\nHere it shows custom `children` in place of an icon and has no menu, so a\nclick only calls `onClick`.",...p.parameters?.docs?.description}}};const $=["UserMenu","OnDesktop"];export{p as OnDesktop,u as UserMenu,$ as __namedExportsOrder,Z as default};
