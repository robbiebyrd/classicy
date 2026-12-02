import{bM as U,r as c,bN as W,bI as q,bJ as d,bO as z,bP as T,bG as I,j as n}from"./iframe-DWv3rrZs.js";const V=({disabled:l=!1,menuItems:u,onClick:p,onSelect:y,menuStatus:k=!1,children:j,className:A,style:N})=>{const t=Array.isArray(u)&&u.length>0,h=U(k),M=c.useContext(W),E=h!==null&&M!==!1,b=!l&&(t||!!p),[K,r]=c.useState(!1),[a,f]=c.useState(!1),m=c.useRef(null),o=c.useRef(null),s=q("Placard",{disabled:l,pressed:!l&&(K||a)},o),w=s.emit,P=c.useRef(a);c.useEffect(()=>{P.current!==a&&(P.current=a,a||w("close",d()))},[a,w]),c.useEffect(()=>{if(!a)return;const e=i=>{m.current&&!m.current.contains(i.target)&&f(!1)};return document.addEventListener("mousedown",e),()=>document.removeEventListener("mousedown",e)},[a]);const R=e=>{l||(s.emit("click",d({menu:t})),t&&(f(i=>!i),a||s.emit("open",d())),p&&p(e))},{watchKeyPress:S,releaseKey:g}=z(o),v=e=>e==="Enter"||e===" ",O=e=>{!e.repeat&&v(e.key)&&(s.emit("press",d()),S(e.key,i=>s.emit("release",{input:"keyboard",lost:i,canceled:!0})))},D=e=>{v(e.key)&&g(e)&&s.emit("release",d({lost:!1,canceled:!1}))},{watchPress:L,releasedOver:G}=T(),H=e=>{e.disabled||(f(!1),y&&y(e.id))},x={className:I("classicyPlacard",s.className,{classicyPlacardInteractive:b,classicyPlacardHasMenu:t}),style:s.style},C=n.jsxs(n.Fragment,{children:[n.jsx("span",{className:"classicyPlacardContent",children:E?h:j}),t&&n.jsx("span",{className:"classicyPlacardArrow","aria-hidden":!0})]});return n.jsxs("div",{className:I("classicyPlacardHolder",A),style:N,ref:m,children:[b?n.jsx("button",{...s.attrs,ref:o,type:"button",tabIndex:0,disabled:l,"aria-haspopup":t?"menu":void 0,"aria-expanded":t?a:void 0,...x,onClick:R,onKeyDown:O,onKeyUp:D,onMouseDown:()=>{r(!0),s.emit("press",{input:"pointer"}),L({isOver:e=>e instanceof Node&&!!o.current?.contains(e),onRelease:e=>{r(!1),s.emit("release",{input:"pointer",lost:!1,canceled:e})},onLost:()=>{r(!1),s.emit("release",{input:"pointer",lost:!0,canceled:!0})}})},onMouseUp:e=>{r(!1),!G(e.nativeEvent)&&s.emit("release",{input:"pointer",lost:!1,canceled:!1})},onMouseLeave:()=>r(!1),children:C}):n.jsx("div",{...s.attrs,ref:o,...x,children:C}),t&&a&&n.jsx("ul",{className:"classicyPlacardMenu",role:"menu",children:u?.map(e=>n.jsx("li",{role:"none",children:n.jsx("button",{type:"button",role:"menuitem",className:"classicyPlacardMenuItem",disabled:e.disabled,onClick:()=>H(e),children:e.title})},e.id))})]})};V.__docgenInfo={description:`A Platinum placard (HIGOS8 Ch.2 "Placards", p.46): a small beveled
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
\`\`\``,methods:[],displayName:"ClassicyPlacard",props:{disabled:{defaultValue:{value:"false",computed:!1},required:!1},menuStatus:{defaultValue:{value:"false",computed:!1},required:!1}}};export{V as C};
