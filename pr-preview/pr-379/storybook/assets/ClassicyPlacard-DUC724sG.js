import{bN as F,r as n,bO as G,bJ as V,bK as d,bP as _,bQ as B,bH as h,j as t,ac as J}from"./iframe-C0og6ZPs.js";const Q=({disabled:l=!1,menuItems:u,onClick:f,onSelect:v,menuStatus:j=!1,children:M,className:N,style:R})=>{const c=Array.isArray(u)&&u.length>0,w=F(j),S=n.useContext(G),E=w!==null&&S!==!1,P=!l&&(c||!!f),[K,r]=n.useState(!1),[a,m]=n.useState(!1),[O,p]=n.useState(null),b=n.useRef(null),y=n.useRef(null),i=n.useRef(null),s=V("Placard",{disabled:l,pressed:!l&&(K||a)},i),x=s.emit,C=n.useRef(a);n.useEffect(()=>{C.current!==a&&(C.current=a,a||x("close",d()))},[a,x]),n.useEffect(()=>{if(!a)return;const e=o=>{y.current&&!y.current.contains(o.target)&&m(!1)};return document.addEventListener("mousedown",e),()=>document.removeEventListener("mousedown",e)},[a]);const g=e=>{l||(s.emit("click",d({menu:c})),c&&(p(null),m(o=>!o),a||s.emit("open",d())),f&&f(e))},{watchKeyPress:L,releaseKey:D}=_(i),k=e=>e==="Enter"||e===" ",H=e=>{!e.repeat&&k(e.key)&&(s.emit("press",d()),L(e.key,o=>s.emit("release",{input:"keyboard",lost:o,canceled:!0})))},q=e=>{k(e.key)&&D(e)&&s.emit("release",d({lost:!1,canceled:!1}))},{watchPress:T,releasedOver:U}=B(),W=()=>{const o=Array.from(b.current?.querySelectorAll(".classicyPlacardMenuItem")??[]).indexOf(document.activeElement);p(u?.[o]?.id??null)},z=e=>{e.disabled||(m(!1),v&&v(e.id))},I={className:h("classicyPlacard",s.className,{classicyPlacardInteractive:P,classicyPlacardHasMenu:c}),style:s.style},A=t.jsxs(t.Fragment,{children:[t.jsx("span",{className:"classicyPlacardContent",children:E?w:M}),c&&t.jsx("span",{className:"classicyPlacardArrow","aria-hidden":!0})]});return t.jsxs("div",{className:h("classicyPlacardHolder",N),style:R,ref:y,children:[P?t.jsx("button",{...s.attrs,ref:i,type:"button",tabIndex:0,disabled:l,"aria-haspopup":c?"menu":void 0,"aria-expanded":c?a:void 0,...I,onClick:g,onKeyDown:H,onKeyUp:q,onMouseDown:()=>{r(!0),s.emit("press",{input:"pointer"}),T({isOver:e=>e instanceof Node&&!!i.current?.contains(e),onRelease:e=>{r(!1),s.emit("release",{input:"pointer",lost:!1,canceled:e})},onLost:()=>{r(!1),s.emit("release",{input:"pointer",lost:!0,canceled:!0})}})},onMouseUp:e=>{r(!1),!U(e.nativeEvent)&&s.emit("release",{input:"pointer",lost:!1,canceled:!1})},onMouseLeave:()=>r(!1),children:A}):t.jsx("div",{...s.attrs,ref:i,...I,children:A}),c&&a&&t.jsx("ul",{className:"classicyPlacardMenu",role:"menu",ref:b,children:u?.map(e=>t.jsx("li",{role:"none",onMouseEnter:()=>p(e.id),onMouseLeave:W,children:t.jsx("button",{type:"button",role:"menuitem",className:h("classicyPlacardMenuItem",J({hover:O===e.id})),disabled:e.disabled,onFocus:()=>p(e.id),onClick:()=>z(e),children:e.title})},e.id))})]})};Q.__docgenInfo={description:`A Platinum placard (HIGOS8 Ch.2 "Placards", p.46): a small beveled
information panel, normally pinned to a document window's bottom-left
corner beside the horizontal scroll bar \u2014 pass it as \`ClassicyWindow\`'s
\`placard\` prop to put it there. Its children are the displayed text, such
as an item count or the current magnification.

It has three looks: normal, pressed and disabled. A plain placard is
static information (a \`<div>\`). Given \`onClick\` or \`menuItems\` it becomes
a \`<button>\` that plays the button click sounds (the appearance package's
press/release hooks); with \`menuItems\` it shows a down-arrow and opens a
small menu (closed by an outside click) whose choice is reported through
\`onSelect\`.

\`\`\`tsx
<ClassicyWindow
    id="doc" appId={appId}
    placard={
        <ClassicyPlacard menuItems={zoomItems} onSelect={setZoom}>100%</ClassicyPlacard>
    }
/>
\`\`\``,methods:[],displayName:"ClassicyPlacard",props:{disabled:{defaultValue:{value:"false",computed:!1},required:!1},menuStatus:{defaultValue:{value:"false",computed:!1},required:!1}}};export{Q as C};
