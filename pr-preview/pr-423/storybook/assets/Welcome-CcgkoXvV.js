import{j as e}from"./iframe-Da2vl7y_.js";import{u as a,M as i}from"./blocks-CmUd6tQE.js";import"./preload-helper-lYVji2nR.js";function t(n){const s={a:"a",code:"code",em:"em",h1:"h1",h2:"h2",h3:"h3",li:"li",p:"p",pre:"pre",strong:"strong",ul:"ul",...a(),...n.components};return e.jsxs(e.Fragment,{children:[e.jsx(i,{title:"Welcome"}),`
`,e.jsx(s.h1,{id:"classicy",children:"Classicy"}),`
`,e.jsx(s.p,{children:`Classicy draws the classic desktops in React: Mac OS 8 (Platinum), System 7
and Windows 98. You write apps as React components, and Classicy gives them
the desktop: windows, menus, a Finder, dialogs, balloon help, sound, a
virtual file system and saved state.`}),`
`,e.jsxs(s.p,{children:["Each look is an ",e.jsx(s.strong,{children:"Appearance Package"}),` over one framework. The framework
holds the behavior, and a package draws it and may rearrange it. Under
Windows 98, for one, each window has its own menu bar and a taskbar takes
the place of the menu bar at the top of the screen. Every component in this
Storybook runs under all three packages.`]}),`
`,e.jsxs(s.p,{children:[`Each package follows its system's own interface guidelines closely, and the
components cite the page or figure they reproduce. Platinum follows Apple's
`,e.jsx(s.em,{children:"Mac OS 8 Human Interface Guidelines"}),` (HIGOS8), and Windows 98 follows
Microsoft's `,e.jsx(s.em,{children:"Windows Interface Guidelines"})," (WIG)."]}),`
`,e.jsxs(s.p,{children:[e.jsx(s.a,{href:"https://classicy.ing",rel:"nofollow",children:"Website"}),` \xB7
`,e.jsx(s.a,{href:"https://robbiebyrd.github.io/classicy/",rel:"nofollow",children:"Live demo"}),` \xB7
`,e.jsx(s.a,{href:"https://github.com/robbiebyrd/classicy",rel:"nofollow",children:"GitHub"}),` \xB7
`,e.jsx(s.a,{href:"https://www.npmjs.com/package/@classicy/classicy",rel:"nofollow",children:"npm"})]}),`
`,e.jsx(s.h2,{id:"using-this-storybook",children:"Using this Storybook"}),`
`,e.jsxs(s.p,{children:["Each component has a ",e.jsx(s.strong,{children:"Docs"}),` page. It opens with what the component is and
when you would use it. Below that is every story, each with a line on what
it shows, and a props table you can edit through `,e.jsx(s.strong,{children:"Controls"}),"."]}),`
`,e.jsx(s.p,{children:"The sidebar groups the pages:"}),`
`,e.jsxs(s.ul,{children:[`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Controls"}),`: standalone widgets, such as buttons, inputs, pop-up menus,
sliders, pickers, tabs, tables, trees and editors.`]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Dialogs"}),`: alerts, input dialogs, the Assistant (a paged wizard), and the
Open and Save file dialogs.`]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Desktop"}),`: the desktop, windows, the menu bar, menus, desktop icons, the
Control Strip, and apps.`]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"System"}),": startup and crash screens, cursors, and pixel art."]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Extensions"}),": Apple Guide and the screen savers."]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Appearance"}),`: scenes that belong to one package, such as System 7's
windows and Windows 98's taskbar and Start menu. Its page `,e.jsx(s.strong,{children:"Icons"}),` lists
every icon key with the picture each package draws.`]}),`
`]}),`
`,e.jsx(s.p,{children:"While you browse:"}),`
`,e.jsxs(s.ul,{children:[`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Packages."})," The ",e.jsx(s.strong,{children:"Package"}),` menu in the toolbar switches every story
between Platinum, System 7 and Windows 98. A story made for one package
keeps that package whatever the menu says.`]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Themes."})," The ",e.jsx(s.strong,{children:"Theme"}),` menu in the toolbar (the paintbrush) lists every
package's themes, each labeled with its package: Platinum's 21, from
`,e.jsx(s.em,{children:"Default"})," and ",e.jsx(s.em,{children:"Bondi"})," to ",e.jsx(s.em,{children:"Sunny"}),`, System 7's two, and Windows 98's 34
color schemes. Choose a theme of the package you are looking at. A theme
of another package is ignored, and the story draws its package's default
look.`]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Desktop stories."})," Stories under ",e.jsx(s.strong,{children:"Desktop"}),` render inside a real
`,e.jsx(s.code,{children:"ClassicyDesktop"}),`, with its store, its sounds and the package's shell. On
their Docs pages they show in a framed preview.`]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Nothing is saved."}),` A real Classicy desktop saves its state to
`,e.jsx(s.code,{children:"localStorage"})," (key ",e.jsx(s.code,{children:"classicyDesktopState"}),`). A story does not: it starts
from the default state every time, so reloading the page resets it. The
one story that keeps its state across a reload, to show that a host's
page does, says so in its description.`]}),`
`]}),`
`,e.jsx(s.h2,{id:"install",children:"Install"}),`
`,e.jsx(s.p,{children:`A host installs the framework and at least one Appearance Package, at the
same version:`}),`
`,e.jsx(s.pre,{children:e.jsx(s.code,{className:"language-sh",children:`npm install @classicy/classicy @classicy/appearance-platinum
`})}),`
`,e.jsxs(s.p,{children:["React 18 or 19 (",e.jsx(s.code,{children:"react"})," and ",e.jsx(s.code,{children:"react-dom"}),") is the only peer dependency."]}),`
`,e.jsxs(s.p,{children:["Importing ",e.jsx(s.code,{children:"@classicy/classicy"}),` brings its styles with it: the bundle adds its stylesheet
to the page's `,e.jsx(s.code,{children:"<head>"}),` the first time it loads, so there is no CSS file to
import or loader to configure. Importing an Appearance Package registers its
look the same way. The bundled fonts (ChicagoFLF, Charcoal,
Geneva, Monaco and more) are files that the Platinum appearance package
registers at runtime, so there is nothing to import for them either.`]}),`
`,e.jsxs(s.p,{children:[`A Vite host also has to keep the packages out of the dev server's
dependency pre-bundle.
`,e.jsx(s.a,{href:"https://github.com/robbiebyrd/classicy/blob/main/docs/HOSTING.md",rel:"nofollow",children:"Hosting Classicy"}),`
shows how, and covers other bundlers, a strict Content Security Policy and
server rendering.`]}),`
`,e.jsx(s.h2,{id:"quick-start",children:"Quick start"}),`
`,e.jsxs(s.p,{children:[e.jsx(s.code,{children:"Classicy"}),` is the whole system in one tag: the store, sound and
analytics provider (`,e.jsx(s.code,{children:"ClassicyAppManagerProvider"}),`) with the desktop
(`,e.jsx(s.code,{children:"ClassicyDesktop"}),`) inside it. Apps are its children, and each app is a
`,e.jsx(s.code,{children:"ClassicyApp"})," holding ",e.jsx(s.code,{children:"ClassicyWindow"}),"s."]}),`
`,e.jsxs(s.p,{children:["This is a whole page: the look is imported once, ",e.jsx(s.code,{children:"MyApp"}),` is one app with one
window, and `,e.jsx(s.code,{children:"Root"})," puts it on the desktop."]}),`
`,e.jsx(s.pre,{children:e.jsx(s.code,{className:"language-tsx",children:`import "@classicy/appearance-platinum";
import {
  ClassicyApp,
  ClassicyButton,
  Classicy,
  ClassicyWindow,
} from "@classicy/classicy";
import appIcon from "./my-app.png";

export const MyApp = () => (
  <ClassicyApp id="MyApp.app" name="MyApp" icon={appIcon} defaultWindow="myapp_main">
    <ClassicyWindow
      id="myapp_main"
      appId="MyApp.app"
      title="My App"
      icon={appIcon}
      initialSize={[400, 300]}
      initialPosition={["center", "center"]}
    >
      <ClassicyButton onClickFunc={() => alert("Hi")}>Click me</ClassicyButton>
    </ClassicyWindow>
  </ClassicyApp>
);

export const Root = () => (
  <Classicy>
    <MyApp />
  </Classicy>
);
`})}),`
`,e.jsx(s.p,{children:`That app already has a desktop icon, an entry in the Applications folder,
and a window that moves, resizes, zooms and collapses. It also has window
sounds, theming, and a window position that survives a reload.`}),`
`,e.jsx(s.p,{children:`Without the first line the desktop does not draw: the framework registers
no look of its own, and shows a message asking for one instead.`}),`
`,e.jsxs(s.p,{children:["Mount ",e.jsx(s.code,{children:"ClassicyDesktop"}),` eagerly, not lazily: it seeds the store that
every later dispatch relies on.`]}),`
`,e.jsx(s.h2,{id:"core-concepts",children:"Core concepts"}),`
`,e.jsx(s.p,{children:`A few ideas explain most of what the stories show: how apps keep their
state, what the desktop gives every app, and how a look is themed.`}),`
`,e.jsx(s.h3,{id:"apps-windows-and-state",children:"Apps, windows and state"}),`
`,e.jsx(s.p,{children:`Everything on the desktop is state in one store, and an app changes it by
dispatching actions.`}),`
`,e.jsxs(s.ul,{children:[`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"One store."}),` App and desktop state lives in a single Zustand store. Read it
with `,e.jsx(s.code,{children:"useAppManager(selector)"}),`, always through a selector, and change it by
dispatching actions from `,e.jsx(s.code,{children:"useAppManagerDispatch()"}),"."]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Apps."}),` Each app's slice is
`,e.jsx(s.code,{children:"state.System.Manager.Applications.apps[id]"}),`. Its windows form a record keyed
by window id, read and written through `,e.jsx(s.code,{children:"getAppWindow"}),", ",e.jsx(s.code,{children:"listAppWindows"}),`,
`,e.jsx(s.code,{children:"setAppWindow"}),", ",e.jsx(s.code,{children:"updateAppWindow"})," and their siblings. The free-form ",e.jsx(s.code,{children:"data"}),` bag
holds the app's own state.`]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Actions route by prefix."})," ",e.jsx(s.code,{children:"ClassicyWindow*"}),` actions go to windows,
`,e.jsx(s.code,{children:"ClassicyDesktop*"})," to the desktop, ",e.jsx(s.code,{children:"ClassicyApp*"}),` to app lifecycle. An app
claims its own prefix through its manifest.`]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Manifests."}),` A manifest tells the desktop about an app before it runs.
`,e.jsx(s.code,{children:"registerApp({ \u2026 })"}),` declares an app's description, its reducer,
its actions (as zod schemas), and the shape of its `,e.jsx(s.code,{children:"data"}),`. The description
doubles as the app icon's balloon help. Actions marked `,e.jsx(s.code,{children:"scriptable"}),` are
available to HyperCard stack scripts.`]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Persistence."})," State saves to ",e.jsx(s.code,{children:"localStorage"}),` half a second after each
change. Saved state from older versions is migrated automatically when it
loads.`]}),`
`]}),`
`,e.jsx(s.p,{children:"Reading one app's state and opening an app look like this:"}),`
`,e.jsx(s.pre,{children:e.jsx(s.code,{className:"language-tsx",children:`const appState = useAppManager((s) => s.System.Manager.Applications.apps["MyApp.app"]);
const dispatch = useAppManagerDispatch();
dispatch({ type: "ClassicyAppOpen", app: { id: "MyApp.app", name: "MyApp", icon } });
`})}),`
`,e.jsx(s.h3,{id:"the-desktop",children:"The desktop"}),`
`,e.jsx(s.p,{children:`The desktop gives every app the parts below. What each does is the same
under every package; where it is drawn depends on the package.`}),`
`,e.jsxs(s.ul,{children:[`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Menus."})," Each window names its menus in ",e.jsx(s.code,{children:"appMenu"}),`. A package with a
menu bar on the screen, as Platinum and System 7 have, shows the focused
window's menus there, with the system menu, the Help menu and the
application switcher. A package with a menu bar in each window, as
Windows 98 has, shows them in the window. Right-click menus resolve
innermost first: a `,e.jsx(s.code,{children:"ClassicyContextualMenuTarget"}),`, then the window's
`,e.jsx(s.code,{children:"contextMenu"}),`, then the app's, then the desktop's. Each package draws its
own menu frame; Platinum's is matched to the open menu in HIGOS8
Figure 6-15.`]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Balloon Help."}),` A short explanation that appears when the pointer rests
on something. Platinum and System 7 draw it as a balloon, and Windows 98
as a ToolTip. Wrap any element in `,e.jsx(s.code,{children:"ClassicyBalloonHelp"}),`, or use the
`,e.jsx(s.code,{children:"useClassicyBalloonHelp"}),` hook on an element you already own. The user can
turn balloons off globally.`]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Control Strip."}),` A row of small module buttons for things a person
changes often. Sound and Screen Saver are built in, and apps add more with
`,e.jsx(s.code,{children:"registerClassicyControlStripModule"}),`. Platinum and System 7 draw it as a
strip floating at the edge of the desktop; under Windows 98 the modules
are icons in the taskbar's status area. Users show, hide and reorder
modules in its control panel.`]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Screen savers."}),` A saver starts after an idle timeout. Each package
brings its own: Platinum and System 7 share twelve After Dark-style
savers, and Windows 98 has Windows' own. Register yours with
`,e.jsx(s.code,{children:"registerClassicyScreenSaver"}),"."]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Files."})," ",e.jsx(s.code,{children:"ClassicyFileSystem"}),` is a browser-local file tree behind Finder,
the Open and Save dialogs, and `,e.jsx(s.code,{children:"ClassicyFileBrowser"}),`. A registered adapter
can mirror it to a backend.`]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Sound."}),` Interface sounds play from audio sprites by event name, with a
system volume and a separate alert volume.`]}),`
`]}),`
`,e.jsx(s.h3,{id:"theming",children:"Theming"}),`
`,e.jsx(s.p,{children:`A theme belongs to one Appearance Package and sets its typography, system
palette, accent colors and desktop pattern or picture. Themes are JSON.`}),`
`,e.jsxs(s.p,{children:["The ",e.jsx(s.strong,{children:"Appearance"}),` control panel switches packages and themes, and edits
colors, fonts and the desktop. The first edit to a built-in theme
forks it into a `,e.jsx(s.em,{children:"Custom"}),` theme, so built-ins never change. Themes save to and
load from `,e.jsx(s.code,{children:".json"})," theme files."]}),`
`,e.jsx(s.h3,{id:"diagnostics-and-safety",children:"Diagnostics and safety"}),`
`,e.jsx(s.p,{children:"Three things a host should know about before it ships:"}),`
`,e.jsxs(s.ul,{children:[`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Logging."})," Internal diagnostics go through ",e.jsx(s.code,{children:"classicyLog"}),`. Host apps receive
logs, errors and crash reports, in production too, with
`,e.jsx(s.code,{children:"registerClassicyLogSink"}),"."]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Analytics."})," Pass ",e.jsx(s.code,{children:"gaMeasurementIds"})," or ",e.jsx(s.code,{children:"gtmContainerId"}),` to
`,e.jsx(s.code,{children:"ClassicyAppManagerProvider"}),`. Windows then send a pageview when they open or
gain focus, and `,e.jsx(s.code,{children:"useClassicyAnalytics()"}),` sends your own events. With neither
set, nothing is sent.`]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.strong,{children:"Untrusted actions."}),` Actions from untrusted sources, such as HyperCard stack
scripts, must clear a fixed guard and a deny-by-default allowlist in the
store itself. A script can open apps, but it can never reach desktop or
window internals.`]}),`
`]}),`
`,e.jsx(s.h2,{id:"developing-classicy",children:"Developing Classicy"}),`
`,e.jsxs(s.p,{children:[`The repository is a pnpm workspace of five packages: the framework at its
root, the three Appearance Packages and `,e.jsx(s.code,{children:"create-classicy"}),". An ",e.jsx(s.code,{children:"example/"}),`
app consumes them. These commands cover the usual loop:`]}),`
`,e.jsx(s.pre,{children:e.jsx(s.code,{className:"language-sh",children:`pnpm install           # library + example workspace
pnpm build:source      # build the library (fastest)
pnpm preview           # build, then run the example desktop
pnpm storybook         # this component showcase
pnpm lint && pnpm exec tsc --noEmit -p . && pnpm test   # three of the checks CI runs
`})}),`
`,e.jsxs(s.p,{children:["CI also type-checks these stories (",e.jsx(s.code,{children:"pnpm storybook:typecheck"}),`) and builds
the example app.`]}),`
`,e.jsx(s.h2,{id:"further-reading",children:"Further reading"}),`
`,e.jsxs(s.ul,{children:[`
`,e.jsxs(s.li,{children:[e.jsx(s.a,{href:"https://github.com/robbiebyrd/classicy/blob/main/docs/BUILDING-APPS.md",rel:"nofollow",children:"Building a Classicy App"}),`:
the step-by-step guide to apps, windows, manifests, reducers, menus, files,
dialogs, sound, persistence and testing, with the traps that cost the most
time. It also ships in the package at
`,e.jsx(s.code,{children:"node_modules/@classicy/classicy/docs/BUILDING-APPS.md"}),"."]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.a,{href:"https://github.com/robbiebyrd/classicy/blob/main/docs/APPEARANCE-PACKAGES.md",rel:"nofollow",children:"Appearance Packages"}),`:
the three looks compared, and how a host loads several.`]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.a,{href:"https://github.com/robbiebyrd/classicy/blob/main/docs/AGENT-REFERENCE.md",rel:"nofollow",children:"Agent Reference"}),`:
every public component, prop, action and registry in one flat, searchable
reference, written for AI coding agents and handy for people too.`]}),`
`,e.jsxs(s.li,{children:[e.jsx(s.a,{href:"https://github.com/robbiebyrd/classicy#readme",rel:"nofollow",children:"README"}),`: what Classicy
ships, its packages, the quick start and acknowledgments.`]}),`
`]})]})}function d(n={}){const{wrapper:s}={...a(),...n.components};return s?e.jsx(s,{...n,children:e.jsx(t,{...n})}):t(n)}export{d as default};
