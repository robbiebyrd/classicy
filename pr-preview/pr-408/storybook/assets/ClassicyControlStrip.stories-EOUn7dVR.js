import{Z as r,j as t,r as h,_ as x,w as g,$ as M,a0 as v,u as I}from"./iframe-CP9IBOE-.js";import{a as D,C as A}from"./ClassicyAppearanceProbe-Drjdcc0h.js";import{d as f}from"./helpers-CUL27uqh.js";import"./preload-helper-DSoylpxN.js";const{fn:T}=__STORYBOOK_MODULE_TEST__,F={title:"Desktop/ControlStrip",component:r,parameters:{...f,classicy:{desktop:!0,controlStrip:!1},docs:{...f.docs,description:{component:`A row of small module buttons for things a person changes often, such as the
sound volume. Each button opens a small menu or panel. An app adds a module
with \`registerClassicyControlStripModule\`.

These stories show the strip that Platinum and System 7 draw, floating at
the edge of the desktop. Under a package with a taskbar, such as Windows 98,
the same modules are icons in the taskbar's status area.`}}}},S=e=>{h.useEffect(()=>{for(const s of e)M(s);return()=>{for(const s of e)v(s.id)}},[e])},b={id:"story-file-sharing",label:"File Sharing",icon:g.system.controlStrip.fileSharing,order:1,menuItems:()=>{const[e,s]=h.useState(!1);return[{id:"file-sharing-status",title:e?"1 User Connected":"No Users Connected",disabled:!0,className:"classicyControlStripStatus"},{id:"spacer"},{id:"file-sharing-open",title:"Open File Sharing Control Panel",onClickFunc:T()},{id:"spacer"},{id:"file-sharing-toggle",title:e?"Turn File Sharing Off":"Turn File Sharing On",onClickFunc:()=>s(o=>!o)}]}},w={id:"story-cd",label:"CD",icon:g.system.controlStrip.cd,order:2,menuItems:[{id:"cd-status",title:"No Audio CD",disabled:!0,className:"classicyControlStripStatus"}]},n={},a={render:e=>(h.useEffect(()=>{let s=0,o=0;const y=window.setInterval(()=>{s+=1;const C=document.querySelector(".classicyBevelButtonPopup");(s>25||C&&o++>2)&&window.clearInterval(y),!C&&(o=0,document.querySelector('.classicyControlStripModule[aria-label="Screen Saver"]')?.click())},400);return()=>window.clearInterval(y)},[]),t.jsx(r,{...e}))},k=[b,w],i={render:e=>(S(k),t.jsx(r,{...e}))},P={id:"story-weather",appId:"StoryWeather.app",label:"Weather",icon:g.system.controlStrip.sleep,menuItems:[{id:"weather-status",title:"Clear, 72\xB0",disabled:!0,className:"classicyControlStripStatus"}]},E=[P],l={render:e=>{S(E);const[s,o]=h.useState(!0);return t.jsxs(t.Fragment,{children:[s&&t.jsx(x,{id:"StoryWeather.app",name:"Weather",icon:g.system.extension,extension:!0}),t.jsxs("button",{type:"button",onClick:()=>o(y=>!y),children:[s?"Remove":"Install"," the Weather extension"]}),t.jsx(r,{...e})]})}},c={args:{disabledModules:["classicy-sound","classicy-screen-saver"]},render:e=>(S(k),t.jsx(r,{...e}))},j=Array.from({length:6},(e,s)=>({...s%2?w:b,id:`story-module-${s}`})),d={args:{defaultWidth:90},render:e=>(S(j),t.jsx(r,{...e}))},p={args:{defaultCollapsed:!0}},u={render:e=>{const s=I();return h.useEffect(()=>(s({type:"ClassicyDesktopControlStripSetPosition",edge:"right",bottom:160}),()=>s({type:"ClassicyDesktopControlStripSetPosition",edge:"left",bottom:0})),[s]),t.jsx(r,{...e})}},m={args:n.args,render:e=>t.jsx(A,{children:t.jsx(r,{...e})}),parameters:D("600px")};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:"{}",...n.parameters?.docs?.source},description:{story:`The built-in modules: Sound pops up Figure 2-16's volume slider; Screen
Saver (contributed by the desktop's Screen Saver extension) is a menu.`,...n.parameters?.docs?.description}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  render: args => {
    // The Screen Saver extension registers its module once the desktop
    // has mounted, and the story frame may still resize as it settles,
    // which closes an open pop-up: click the module as the user would
    // until its menu stays open.
    useEffect(() => {
      let tries = 0;
      let openTicks = 0;
      const timer = window.setInterval(() => {
        tries += 1;
        // Open: once it has stayed open a beat, the story is done.
        const opened = document.querySelector(".classicyBevelButtonPopup");
        if (tries > 25 || opened && openTicks++ > 2) {
          window.clearInterval(timer);
        }
        if (opened) return;
        openTicks = 0;
        document.querySelector<HTMLElement>('.classicyControlStripModule[aria-label="Screen Saver"]')?.click();
      }, 400);
      return () => window.clearInterval(timer);
    }, []);
    return <ClassicyControlStrip {...args} />;
  }
}`,...a.parameters?.docs?.source},description:{story:`The Screen Saver module's menu open: the strip sits at the bottom of the
screen, so the menu, placed below its module first, flips up above it,
and its scroll cap follows it there, so all of its items show.`,...a.parameters?.docs?.description}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  render: args => {
    useStoryModules(customModules);
    return <ClassicyControlStrip {...args} />;
  }
}`,...i.parameters?.docs?.source},description:{story:"Two modules an app registered with `registerClassicyControlStripModule`,\nFile Sharing and a CD player, shown with the built-in ones.",...i.parameters?.docs?.description}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  render: args => {
    useStoryModules(extensionModules);
    const [installed, setInstalled] = useState(true);
    return <>
                {installed && <ClassicyApp id="StoryWeather.app" name="Weather" icon={ClassicyIcons.system.extension} extension />}
                <button type="button" onClick={() => setInstalled(i => !i)}>
                    {installed ? "Remove" : "Install"} the Weather extension
                </button>
                <ClassicyControlStrip {...args} />
            </>;
  }
}`,...l.parameters?.docs?.source},description:{story:`A module that belongs to an extension, Weather. It shows only while the
extension is mounted: use the button to remove the extension and install it
again, and watch the module go and come back.`,...l.parameters?.docs?.description}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    disabledModules: ["classicy-sound", "classicy-screen-saver"]
  },
  render: args => {
    useStoryModules(customModules);
    return <ClassicyControlStrip {...args} />;
  }
}`,...c.parameters?.docs?.source},description:{story:"Built-ins turned off by the host: only the registered modules show.",...c.parameters?.docs?.description}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    defaultWidth: 90
  },
  render: args => {
    useStoryModules(manyModules);
    return <ClassicyControlStrip {...args} />;
  }
}`,...d.parameters?.docs?.source},description:{story:"A strip too narrow for its modules (`defaultWidth: 90`): the scroll arrows\nstep through them.",...d.parameters?.docs?.description}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    defaultCollapsed: true
  }
}`,...p.parameters?.docs?.source},description:{story:"`defaultCollapsed`: the strip starts closed, with only its tab showing.\nClick the tab to open it.",...p.parameters?.docs?.description}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  render: args => {
    const dispatch = useAppManagerDispatch();
    useEffect(() => {
      dispatch({
        type: "ClassicyDesktopControlStripSetPosition",
        edge: "right",
        bottom: 160
      });
      return () => dispatch({
        type: "ClassicyDesktopControlStripSetPosition",
        edge: "left",
        bottom: 0
      });
    }, [dispatch]);
    return <ClassicyControlStrip {...args} />;
  }
}`,...u.parameters?.docs?.source},description:{story:`Control-drag the collapse box to move the strip: it follows the pointer up
and down and docks to the edge on the pointer's half of the desktop. Docked
right it is mirrored: the tab leads and points left. This story starts it
there, part-way up, and puts it back at the lower left when it closes.`,...u.parameters?.docs?.description}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: Default.args,
  render: (args: ComponentProps<typeof ClassicyControlStrip>) => <ClassicyAppearanceProbe>
            <ClassicyControlStrip {...args} />
        </ClassicyAppearanceProbe>,
  parameters: appearanceHooksParameters("600px")
}`,...m.parameters?.docs?.source},description:{story:"The Appearance Package hook surface, under the Storybook probe package:\nevery root `decorate()` reaches is outlined (green while pressed), and every\nevent the component emits is logged in the Actions panel.",...m.parameters?.docs?.description}}};const R=["Default","ModuleMenuOpen","CustomModules","ExtensionModule","DisabledBuiltIns","Scrolling","Collapsed","DockedRight","AppearanceHooks"];export{m as AppearanceHooks,p as Collapsed,i as CustomModules,n as Default,c as DisabledBuiltIns,u as DockedRight,l as ExtensionModule,a as ModuleMenuOpen,d as Scrolling,R as __namedExportsOrder,F as default};
