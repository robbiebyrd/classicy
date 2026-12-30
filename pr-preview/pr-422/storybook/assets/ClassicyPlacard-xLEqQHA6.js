import{bS as z,r as n,bT as F,bO as G,bP as d,bU as _,bV as B,bI as h,j as t,ab as Z}from"./iframe-B2C1j-SP.js";const J=({disabled:l=!1,menuItems:u,onClick:f,onSelect:v,menuStatus:S=!1,children:j,className:M,style:R})=>{const c=Array.isArray(u)&&u.length>0,w=z(S),E=n.useContext(F),N=w!==null&&E!==!1,b=!l&&(c||!!f),[K,r]=n.useState(!1),[a,m]=n.useState(!1),[O,p]=n.useState(null),P=n.useRef(null),y=n.useRef(null),i=n.useRef(null),s=G("Placard",{disabled:l,pressed:!l&&(K||a)},i),x=s.emit,C=n.useRef(a);n.useEffect(()=>{C.current!==a&&(C.current=a,a||x("close",d()))},[a,x]),n.useEffect(()=>{if(!a)return;const e=o=>{y.current&&!y.current.contains(o.target)&&m(!1)};return document.addEventListener("mousedown",e),()=>document.removeEventListener("mousedown",e)},[a]);const g=e=>{l||(s.emit("click",d({menu:c})),c&&(p(null),m(o=>!o),a||s.emit("open",d())),f&&f(e))},{watchKeyPress:L,releaseKey:D}=_(i),I=e=>e==="Enter"||e===" ",T=e=>{!e.repeat&&I(e.key)&&(s.emit("press",d()),L(e.key,o=>s.emit("release",{input:"keyboard",lost:o,canceled:!0})))},U=e=>{I(e.key)&&D(e)&&s.emit("release",d({lost:!1,canceled:!1}))},{watchPress:q,releasedOver:H}=B(),V=()=>{const o=Array.from(P.current?.querySelectorAll(".classicyPlacardMenuItem")??[]).indexOf(document.activeElement);p(u?.[o]?.id??null)},W=e=>{e.disabled||(m(!1),v&&v(e.id))},k={className:h("classicyPlacard",s.className,{classicyPlacardInteractive:b,classicyPlacardHasMenu:c}),style:s.style},A=t.jsxs(t.Fragment,{children:[t.jsx("span",{className:"classicyPlacardContent",children:N?w:j}),c&&t.jsx("span",{className:"classicyPlacardArrow","aria-hidden":!0})]});return t.jsxs("div",{className:h("classicyPlacardHolder",M),style:R,ref:y,children:[b?t.jsx("button",{...s.attrs,ref:i,type:"button",tabIndex:0,disabled:l,"aria-haspopup":c?"menu":void 0,"aria-expanded":c?a:void 0,...k,onClick:g,onKeyDown:T,onKeyUp:U,onMouseDown:()=>{r(!0),s.emit("press",{input:"pointer"}),q({isOver:e=>e instanceof Node&&!!i.current?.contains(e),onRelease:e=>{r(!1),s.emit("release",{input:"pointer",lost:!1,canceled:e})},onLost:()=>{r(!1),s.emit("release",{input:"pointer",lost:!0,canceled:!0})}})},onMouseUp:e=>{r(!1),!H(e.nativeEvent)&&s.emit("release",{input:"pointer",lost:!1,canceled:!1})},onMouseLeave:()=>r(!1),children:A}):t.jsx("div",{...s.attrs,ref:i,...k,children:A}),c&&a&&t.jsx("ul",{className:"classicyPlacardMenu",role:"menu",ref:P,children:u?.map(e=>t.jsx("li",{role:"none",onMouseEnter:()=>p(e.id),onMouseLeave:V,children:t.jsx("button",{type:"button",role:"menuitem",className:h("classicyPlacardMenuItem",Z({hover:O===e.id})),disabled:e.disabled,onFocus:()=>p(e.id),onClick:()=>W(e),children:e.title})},e.id))})]})};J.__docgenInfo={description:`A Platinum placard (HIGOS8 Ch.2 "Placards", p.46): a small beveled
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
\`\`\``,methods:[],displayName:"ClassicyPlacard",props:{disabled:{defaultValue:{value:"false",computed:!1},required:!1},menuStatus:{defaultValue:{value:"false",computed:!1},required:!1}}};export{J as C};
