import "@classicy/appearance-platinum";
import {
	Classicy,
	ClassicyAlert,
	ClassicyApp,
	ClassicyBevelButton,
	ClassicyButton,
	ClassicyCheckbox,
	ClassicyContextualMenu,
	ClassicyDisclosure,
	ClassicyListBox,
	ClassicyLittleArrows,
	ClassicyMenu,
	type ClassicyMenuItem,
	ClassicyPopUpMenu,
	ClassicyProgressBar,
	ClassicyRadioInput,
	ClassicyScrollArea,
	ClassicySlider,
	ClassicyTable,
	ClassicyTabs,
	ClassicyWindow,
	dispatch,
	registerApp,
} from "@classicy/classicy";
import {
	type ComponentProps,
	type CSSProperties,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import { createRoot } from "react-dom/client";
import { fillLayer } from "../../src/models/fills.ts";
import type { Image } from "../../src/pixels.ts";
import { CHECK_FILLS, FILL_THICKNESS } from "./checkFills.ts";

// The page the browser checks shoot. `openHost` builds and serves it, and the
// query says what it shows:
//   ?show=window&part=<part>&state=<active|inactive|collapsed>
//     &w=<content width>&h=<content height>&title=<text>
//     &boxes=<close,zoom,collapse>  the control boxes, all three by default
//     &grow=off                     no grow box
//   ?show=controls
//     &arrows=double                each scroll bar with a pair at each end
//   ?show=fills
// `&inherited=off` loads the package's second form, without Platinum's rules.
// A page sets `data-ready` on the document when it can be shot.

const query = new URLSearchParams(window.location.search);
const APP = "Host.app";
const ICON = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"/>')}`;

const nextFrame = () =>
	new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Waits until the element has kept its place and size for ten frames. */
async function atRest(element: Element): Promise<void> {
	let before = "";
	for (let still = 0; still < 10; ) {
		await nextFrame();
		const now = JSON.stringify(element.getBoundingClientRect());
		still = now === before ? still + 1 : 0;
		before = now;
	}
}

async function ready(element: Element): Promise<void> {
	await document.fonts.ready;
	await atRest(element);
	document.documentElement.dataset.ready = "true";
}

/** Opens the host's app once the desktop is there. */
function useHostApp(): void {
	useEffect(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: APP, name: "Host", icon: ICON },
		});
	}, []);
}

function Desktop({
	packageId,
	defaultWindow,
	children,
}: {
	packageId: string;
	defaultWindow: string;
	children: ReactNode;
}) {
	useHostApp();
	return (
		<Classicy
			startupScreen={false}
			defaultMuted
			defaultState={{
				System: { Manager: { Appearance: { packageId } } },
			}}
		>
			<ClassicyApp
				id={APP}
				name="Host"
				icon={ICON}
				defaultWindow={defaultWindow}
			>
				{children}
			</ClassicyApp>
		</Classicy>
	);
}

// ---- show=window ----------------------------------------------------------

type WindowProps = Partial<ComponentProps<typeof ClassicyWindow>>;

/** What makes a window one of the part table's kinds. */
const WINDOW_KINDS: Record<string, WindowProps | "alert"> = {
	"window.document": {},
	"window.movable-modal": { modal: true },
	"window.dialog": { modal: true, movable: false },
	"window.alert": { modal: true, type: "error" },
	"window.movable-alert": "alert",
	"window.utility-titled": { windowType: "utility", utilityTitle: true },
	"window.utility-untitled": { windowType: "utility" },
};

const PLACE: [number, number] = [40, 60];

/**
 * One window whose content area is `w` by `h`, whatever its frame. The core's
 * size of a window holds the title bar too, whose height the package's sheet
 * gives: a first window is measured for it, and a second one replaces it.
 */
function WindowPage({ packageId }: { packageId: string }) {
	const part = query.get("part") ?? "window.document";
	const state = query.get("state") ?? "active";
	const width = Number(query.get("w") ?? 405);
	const height = Number(query.get("h") ?? 300);
	const title = query.get("title") ?? "Untitled";
	const boxes = (query.get("boxes") ?? "close,zoom,collapse").split(",");
	const kind = WINDOW_KINDS[part];
	if (!kind) throw new Error(`there is no window kind for ${part}`);

	const [bar, setBar] = useState<number | null>(null);
	useEffect(() => {
		let stopped = false;
		const run = async () => {
			let target = null;
			while (!target) {
				await nextFrame();
				if (stopped) return;
				target = document.querySelector<HTMLElement>(".hostTarget");
			}
			await atRest(target);
			if (stopped) return;
			if (bar === null) {
				const titleBar = target.querySelector(".classicyWindowTitleBar");
				setBar(titleBar?.getBoundingClientRect().height ?? 0);
				return;
			}
			if (kind === "alert") {
				// An alert takes no size: the core writes that of its contents, and
				// a least width, inline, and does not write them again.
				target.style.width = `${width}px`;
				target.style.height = `${height + bar}px`;
				target.style.minWidth = "0";
				await atRest(target);
			}
			if (state === "collapsed") {
				target
					.querySelector<HTMLElement>(".classicyWindowCollapseBox")
					?.click();
			}
			while (!stopped && !target.classList.contains(state)) await nextFrame();
			await ready(target);
		};
		void run();
		return () => {
			stopped = true;
		};
	}, [bar, state, kind, width, height]);

	const id = bar === null ? "measured" : "target";
	const outer: [number, number] = [width, height + (bar ?? 0)];
	const target =
		kind === "alert" ? (
			<ClassicyAlert
				key={id}
				id={id}
				appId={APP}
				movable
				title={title}
				label=""
				className="hostTarget"
			/>
		) : (
			<ClassicyWindow
				key={id}
				id={id}
				appId={APP}
				title={title}
				className="hostTarget"
				initialPosition={PLACE}
				initialSize={outer}
				minimumSize={[1, 1]}
				idealSize={[outer[0] + 120, outer[1] + 90]}
				scrollable={false}
				closable={boxes.includes("close")}
				zoomable={boxes.includes("zoom")}
				collapsable={boxes.includes("collapse")}
				resizable={query.get("grow") !== "off"}
				{...kind}
			/>
		);
	return (
		<Desktop
			packageId={packageId}
			defaultWindow={state === "inactive" && bar !== null ? "front" : id}
		>
			{target}
			{/* Opened after the other, which it takes the focus from. */}
			{state === "inactive" && bar !== null && (
				<ClassicyWindow
					id="front"
					appId={APP}
					title="Front"
					initialPosition={[PLACE[0] + width + 80, PLACE[1]]}
					initialSize={[200, 100]}
					minimumSize={[1, 1]}
					scrollable={false}
				/>
			)}
		</Desktop>
	);
}

// ---- show=controls --------------------------------------------------------

interface CheckProps {
	part: string;
	state: string;
	size: readonly [width: number, height: number];
	/** The element to shoot, in place of the box itself. */
	find?: string;
	/** What the check holds the mouse down on while it shoots. */
	press?: string;
	/** What the page clicks once, before it is ready. */
	click?: string;
	children: ReactNode;
}

interface Marked {
	element: () => Element | null;
	press?: string;
}

/**
 * What is marked with `data-check` when the page is at rest, by name: some of
 * it is drawn only after the core has measured the page.
 */
const toMark = new Map<string, Marked>();

function markAll(): void {
	for (const [name, { element, press }] of toMark) {
		const shot = element();
		shot?.setAttribute("data-check", name);
		if (press !== undefined) shot?.setAttribute("data-check-press", press);
	}
}

/**
 * One state of one part, in a box of a fixed size, which the check shoots as
 * `<part>|<state>`. The box has a ground of its own color: what the model
 * leaves clear must show it. With `find`, an element inside is shot, whose own
 * size is what the model is drawn at.
 */
function Check({
	part,
	state,
	size: [width, height],
	find,
	press,
	click,
	children,
}: CheckProps) {
	const box = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const name = `${part}|${state}`;
		toMark.set(name, {
			press,
			element: () =>
				(find ? box.current?.querySelector(find) : box.current) ?? null,
		});
		return () => {
			toMark.delete(name);
		};
	}, [part, state, find, press]);
	useEffect(() => {
		if (click) box.current?.querySelector<HTMLElement>(click)?.click();
	}, [click]);
	return (
		<div
			ref={box}
			data-check-ground={find ? undefined : ""}
			style={{
				position: "relative",
				flex: "none",
				width,
				height,
				overflow: find ? "visible" : "hidden",
			}}
		>
			{children}
		</div>
	);
}

/** A control that fills its box. */
const FILL: CSSProperties = {
	position: "absolute",
	inset: 0,
	width: "100%",
	height: "100%",
	margin: 0,
	boxSizing: "border-box",
};
const AT_CORNER: CSSProperties = {
	position: "absolute",
	left: 0,
	top: 0,
	margin: 0,
};

const none = () => {};

const BUTTON: [number, number] = [97, 27];
/** The room of the default ring on each side of its button. */
const RING = 4;

function Buttons() {
	return (
		<>
			{["normal", "pressed", "disabled"].map((state) => (
				<Check
					key={state}
					part="button.push"
					state={state}
					size={BUTTON}
					press={state === "pressed" ? "button" : undefined}
				>
					<ClassicyButton style={FILL} disabled={state === "disabled"} />
				</Check>
			))}
			{["normal", "disabled"].map((state) => (
				<Check
					key={state}
					part="button.default-ring"
					state={state}
					size={[BUTTON[0] + 2 * RING, BUTTON[1] + 2 * RING]}
				>
					<ClassicyButton
						isDefault
						disabled={state === "disabled"}
						style={{
							...FILL,
							inset: RING,
							width: BUTTON[0],
							height: BUTTON[1],
						}}
					/>
				</Check>
			))}
		</>
	);
}

const BEVELS = [
	["bevel-button.small", "small"],
	["bevel-button.normal", "medium"],
	["bevel-button.large", "large"],
] as const;

const ON_AND_OFF = [
	"off",
	"offPressed",
	"offDisabled",
	"on",
	"onPressed",
	"onDisabled",
];

function BevelButtons() {
	return BEVELS.flatMap(([part, bevelWidth]) =>
		ON_AND_OFF.map((state) => (
			<Check
				key={part + state}
				part={part}
				state={state}
				size={[83, 33]}
				press={state.endsWith("Pressed") ? "button" : undefined}
			>
				<ClassicyBevelButton
					bevelWidth={bevelWidth}
					mode="toggle"
					on={state.startsWith("on")}
					controlled
					disabled={state.endsWith("Disabled")}
					style={FILL}
				/>
			</Check>
		)),
	);
}

const MIXED = ["mixed", "mixedPressed", "mixedDisabled"];

function SmallControls() {
	return (
		<>
			{[...ON_AND_OFF, ...MIXED].map((state) => (
				<Check
					key={state}
					part="checkbox"
					state={state}
					size={[20, 20]}
					find="input"
					press={state.endsWith("Pressed") ? "" : undefined}
				>
					<ClassicyCheckbox
						id={`checkbox-${state}`}
						checked={state.startsWith("on")}
						mixed={state.startsWith("mixed")}
						disabled={state.endsWith("Disabled")}
					/>
				</Check>
			))}
			{["on", "onPressed", "onDisabled"].map((state) => (
				<Check
					key={state}
					part="checkbox.alternate"
					state={state}
					size={[20, 20]}
					find="input"
					press={state.endsWith("Pressed") ? "" : undefined}
				>
					<ClassicyCheckbox
						id={`checkbox-x-${state}`}
						mark="x"
						checked
						disabled={state.endsWith("Disabled")}
					/>
				</Check>
			))}
			{[...ON_AND_OFF, ...MIXED].map((state) => (
				<Check
					key={state}
					part="radio"
					state={state}
					size={[20, 20]}
					find=".classicyRadioInputWrapper"
					press={state.endsWith("Pressed") ? "" : undefined}
				>
					<ClassicyRadioInput
						name={`radio-${state}`}
						inputs={[
							{
								id: `radio-${state}`,
								checked: state.startsWith("on"),
								mixed: state.startsWith("mixed"),
								disabled: state.endsWith("Disabled"),
							},
							// A group has one button on, and turns the only one on.
							{ id: `radio-${state}-other`, checked: !state.startsWith("on") },
						]}
					/>
				</Check>
			))}
			{["normal", "disabled", "pressedUp", "pressedDown"].map((state) => (
				<Check
					key={state}
					part="little-arrows"
					state={state}
					size={[20, 30]}
					find=".classicyLittleArrows"
					press={
						{
							pressedUp: "button:first-child",
							pressedDown: "button:last-child",
						}[state]
					}
				>
					<ClassicyLittleArrows
						onStep={none}
						disabled={state === "disabled"}
						style={AT_CORNER}
					/>
				</Check>
			))}
			<Disclosures
				states={["closed", "closedPressed", "open", "openPressed"]}
			/>
		</>
	);
}

/** Triangles. One cannot start open: the page clicks it. */
function Disclosures({ states }: { states: string[] }) {
	return states.map((state) => (
		<Check
			key={state}
			part="disclosure"
			state={state}
			size={[30, 20]}
			find="svg"
			press={state.endsWith("Pressed") ? "" : undefined}
			click={state.startsWith("open") ? ".classicyDisclosureHeader" : undefined}
		>
			<ClassicyDisclosure />
		</Check>
	));
}

/** Whether the page asks the desktop for a pair of arrows at each end. */
const PAIRS = query.get("arrows") === "double";

/** The part that draws a bar, and what its states' names start with. */
function barName(axis: "horizontal" | "vertical", small: boolean) {
	if (PAIRS)
		return {
			part: "scroll-bar.double",
			prefix: `${small ? "small-" : ""}${axis}-`,
		};
	return small
		? { part: "scroll-bar.small", prefix: `${axis}-` }
		: { part: `scroll-bar.${axis}`, prefix: "" };
}

/** A scroll area whose one bar is all that its box shows. */
function ScrollBar({
	axis,
	state,
	small = false,
}: {
	axis: "horizontal" | "vertical";
	state: string;
	/** In a window whose bars are small. */
	small?: boolean;
}) {
	const thickness = small ? 11 : 16;
	const name = barName(axis, small);
	// Of a pair of arrows, the twin is held.
	const twin = PAIRS ? "-twin" : "";
	const across = axis === "horizontal";
	const content = state === "fits" ? 10 : 400;
	const viewport = useRef<HTMLElement>(null);
	// Held at the end of its travel, an arrow moves nothing while it is shot.
	useEffect(() => {
		if (state === "pressedDown") viewport.current?.scrollTo(400, 400);
	}, [state]);
	return (
		<Check
			part={name.part}
			state={`${name.prefix}${state}`}
			size={across ? [120, thickness] : [thickness, 120]}
			press={
				{
					pressedUp: `[data-classicy-part="scroll-arrow-start${twin}"]`,
					pressedDown: `[data-classicy-part="scroll-arrow-end${twin}"]`,
					thumbPressed: '[data-classicy-part="scroll-thumb"]',
				}[state]
			}
		>
			<ClassicyScrollArea
				horizontal={across ? "always" : "never"}
				vertical={across ? "never" : "always"}
				inactive={state === "inactive"}
				viewportRef={viewport}
				style={
					{
						position: "absolute",
						right: 0,
						bottom: 0,
						width: 120,
						height: 120,
						// The thickness of a scheme's bars, which its theme sets.
						...(small ? {} : { "--window-scrollbar-size": "16px" }),
					} as CSSProperties
				}
			>
				<div style={{ width: content, height: content }} />
			</ClassicyScrollArea>
		</Check>
	);
}

const AXES = ["horizontal", "vertical"] as const;
const BAR_STATES = [
	"normal",
	"pressedUp",
	"pressedDown",
	"thumbPressed",
	"fits",
	"inactive",
];

function ScrollBars() {
	return AXES.flatMap((axis) =>
		BAR_STATES.map((state) => (
			<ScrollBar key={axis + state} axis={axis} state={state} />
		)),
	);
}

/**
 * A utility window whose content overflows. Its own bars, small as a utility
 * window's are, show the normal state, and the bars inside it the others.
 */
function SmallBarsWindow() {
	useEffect(() => {
		for (const axis of AXES) {
			const { part, prefix } = barName(axis, true);
			const own = axis === "horizontal" ? "Foot" : "Body";
			toMark.set(`${part}|${prefix}normal`, {
				element: () =>
					document.querySelector(
						`#Host\\.app_small > .classicyWindowContents > .classicyScrollArea${own} > .classicyScrollBar`,
					),
			});
		}
	}, []);
	return (
		<ClassicyWindow
			id="small"
			appId={APP}
			title="Small"
			windowType="utility"
			resizable={false}
			initialPosition={[1260, 820]}
			initialSize={[420, 240]}
		>
			<div style={{ width: 800, height: 400 }}>
				<div style={{ ...SHEET, width: 390 }}>
					{AXES.flatMap((axis) =>
						BAR_STATES.filter((state) => state !== "normal").map((state) => (
							<ScrollBar key={axis + state} axis={axis} state={state} small />
						)),
					)}
				</div>
			</div>
		</ClassicyWindow>
	);
}

/** Asks the desktop for the pairs, where the query says so. */
function useScrollArrows(): void {
	useEffect(() => {
		if (PAIRS)
			dispatch({ type: "ClassicyDesktopSetScrollArrows", arrows: "double" });
	}, []);
}

const SLIDERS = [
	["slider.horizontal", "horizontal", "nondirectional"],
	["slider.down", "horizontal", "down"],
	["slider.up", "horizontal", "up"],
	["slider.vertical", "vertical", "nondirectional"],
	["slider.right", "vertical", "right"],
	["slider.left", "vertical", "left"],
] as const;

function Sliders() {
	return SLIDERS.flatMap(([part, orientation, indicatorDirection]) =>
		["normal", "pressed", "disabled"].map((state) => (
			<Check
				key={part + state}
				part={part}
				state={state}
				size={orientation === "horizontal" ? [120, 30] : [30, 120]}
				find=".classicySlider"
				press={state === "pressed" ? "" : undefined}
			>
				<ClassicySlider
					id={`${part}-${state}`}
					ariaLabel={part}
					value={50}
					orientation={orientation}
					indicatorDirection={indicatorDirection}
					disabled={state === "disabled"}
					tickInterval={
						indicatorDirection === "nondirectional" ? undefined : 25
					}
				/>
			</Check>
		)),
	);
}

/** The bars at both ends of their range, and the one with no value. */
function ProgressBars({ inactive = false }: { inactive?: boolean }) {
	const ending = inactive ? "Inactive" : "";
	return (
		<>
			{[0, 1].map((value) => (
				<Check
					key={value}
					part="progress"
					state={`${value === 0 ? "empty" : "full"}${ending}`}
					size={[160, 14]}
					find="progress"
				>
					<ClassicyProgressBar value={value} max={1} style={{ width: 160 }} />
				</Check>
			))}
			<Check
				part="progress.indeterminate"
				state={inactive ? "inactive" : "normal"}
				size={[160, 14]}
				find="progress"
			>
				<ClassicyProgressBar indeterminate style={{ width: 160 }} />
			</Check>
		</>
	);
}

const TAB_SIZES = ["large", "small"] as const;

/**
 * Tabs without a label. The core has no disabled tab: what is disabled is the
 * scroll arrow at the end of its travel, in a strip too long for its box.
 */
function Tabs() {
	return TAB_SIZES.flatMap((size) => [
		...["rear", "rearPressed", "front", "frontPressed"].map((state) => {
			const at = state.startsWith("front") ? "first" : "last";
			return (
				<Check
					key={size + state}
					part={`tabs.${size}`}
					state={state}
					size={[120, 60]}
					find={`.classicyTabButtonWrapper:${at}-child`}
					press={state.endsWith("Pressed") ? "" : undefined}
				>
					<ClassicyTabs
						size={size}
						tabs={[{ children: null }, { children: null }]}
					/>
				</Check>
			);
		}),
		<Check
			key={`${size}disabled`}
			part={`tabs.${size}`}
			state="rearDisabled"
			size={[120, 60]}
			find=".classicyTabScrollWrapper:has(:disabled)"
		>
			<ClassicyTabs
				size={size}
				tabs={["One tab", "Another tab", "A third tab"].map((title) => ({
					title,
					children: null,
				}))}
			/>
		</Check>,
		<TabPane key={`${size}pane`} size={size} state={size} />,
	]);
}

const TabPane = ({
	size,
	state,
}: {
	size: (typeof TAB_SIZES)[number];
	state: string;
}) => (
	<Check
		part="tabs.pane"
		state={state}
		size={[140, 80]}
		find=".classicyTabsHolder"
	>
		<ClassicyTabs
			size={size}
			tabs={[{ children: <div style={{ height: 30 }} /> }]}
		/>
	</Check>
);

const ROWS = ["One", "Two"].map((name) => ({ name }));

function Lists() {
	return (
		<>
			<Check
				part="list.header"
				state="normal"
				size={[131, 80]}
				find="th.classicyTableColumnHeader"
			>
				<ClassicyTable
					columns={[
						{ id: "name", title: "", accessor: (row) => row.name, width: 131 },
					]}
					rows={ROWS}
					getRowId={(row: { name: string }) => row.name}
				/>
			</Check>
			<Check
				part="list.colors"
				state="listBox"
				size={[131, 80]}
				find=".classicyListBox"
			>
				<ClassicyListBox
					id="list-colors"
					options={ROWS.map(({ name }) => ({ value: name, label: name }))}
				/>
			</Check>
		</>
	);
}

const MENU_ITEMS: ClassicyMenuItem[] = [
	// Always highlighted: the pull-down list of this page shows no highlight
	// under the pointer.
	{ id: "one", title: "One", className: "hover" },
	{ id: "two", title: "Two" },
	{ id: "spacer" },
	{ id: "three", title: "Three" },
];

/** What a menu's own art is not: its text and its rows. */
const MENU_CSS = `
[data-check^="menu"] > * { visibility: hidden; }
`;

/** The small and the mini button are not on whole pixels at their own size. */
const POP_UP_SIZES = {
	medium: {},
	small: { boxSizing: "border-box", height: 28 },
	mini: { boxSizing: "border-box", width: 18, height: 18 },
} as const;

/**
 * A pop-up button. The pressed one has the classes of an open one, and is not
 * opened: its list would lie over it.
 */
function PopUp({
	size,
	state,
}: {
	size: keyof typeof POP_UP_SIZES;
	state: string;
}) {
	const id = `popup-${size}-${state}`;
	const pressed = state === "pressed";
	useEffect(() => {
		document
			.getElementById(id)
			?.querySelector(".classicyPopUpMenuIndicator")
			?.classList.toggle("open", pressed);
	});
	return (
		<ClassicyPopUpMenu
			id={id}
			size={size}
			className={pressed ? "open" : undefined}
			style={POP_UP_SIZES[size]}
			options={[{ value: "a", label: " " }]}
			disabled={state === "disabled"}
		/>
	);
}

function Menus() {
	const surfaces = [
		["menu", "classicySubMenu"],
		["menu.solo", "classicyContextMenu"],
	] as const;
	return (
		<>
			<style>{MENU_CSS}</style>
			<Check part="menu-bar" state="background" size={[405, 20]} find="ul">
				<ul className="classicyDesktopMenu" />
			</Check>
			<Check part="menu-bar" state="gripPressed" size={[40, 20]} find="li">
				<ul className="classicyDesktopMenu">
					<li className="classicyDesktopMenuAppSwitcherGrip pressed" />
				</ul>
			</Check>
			{surfaces.flatMap(([part, list]) =>
				["background", "selected", "divider"].map((state) => (
					<Check
						key={part + state}
						part={part}
						state={state}
						size={[110, 90]}
						find={
							{
								background: `.${list}`,
								selected: "li.classicyMenuItem",
								divider: "hr",
							}[state]
						}
					>
						{part === "menu" ? (
							<ClassicyMenu
								name={`${part}-${state}`}
								menuItems={MENU_ITEMS}
								navClass={list}
								subNavClass={list}
								className="hostMenu"
							/>
						) : (
							<ClassicyContextualMenu
								name={`${part}-${state}`}
								position={[0, 0]}
								menuItems={MENU_ITEMS}
								style={AT_CORNER}
							/>
						)}
					</Check>
				)),
			)}
			{(["medium", "small", "mini"] as const).flatMap((size) =>
				["normal", "pressed", "disabled"].map((state) => (
					<Check
						key={size + state}
						part="popup-menu"
						state={size === "medium" ? state : `${size}-${state}`}
						size={[121, 24]}
						find=".classicyPopUpMenu"
					>
						<PopUp size={size} state={state} />
					</Check>
				)),
			)}
		</>
	);
}

/** Parts the desktop draws, or the windows of the page, and no box holds. */
const OUTSIDE: readonly (readonly [
	name: string,
	selector: string,
	press?: string,
])[] = [
	[
		"menu-bar|item",
		"ul.classicyDesktopMenu > li.classicyMenuItem:nth-child(2)",
	],
	[
		"menu-bar|selected",
		"ul.classicyDesktopMenu > li.classicyMenuItem:nth-child(4)",
		"",
	],
	["menu-bar|grip", ".classicyDesktopMenuAppSwitcherGrip"],
	["window.header|normal", "#Host\\.app_controls .classicyWindowHeader"],
	["window.header|dimmed", "#Host\\.app_inactive .classicyWindowHeader"],
	["desktop.text|text", ".classicyDesktopIcon:not(.selected) p"],
];

const SHEET: CSSProperties = {
	display: "flex",
	flexWrap: "wrap",
	alignItems: "flex-start",
	gap: 8,
	padding: 8,
};

/**
 * Every control of the part table, in one window, and the ones a scheme has
 * inactive art for again in a window behind it.
 */
function ControlsPage({ packageId }: { packageId: string }) {
	useScrollArrows();
	useEffect(() => {
		const run = async () => {
			let shown = null;
			while (!shown) {
				await nextFrame();
				shown = document.querySelector("#Host\\.app_controls");
			}
			await atRest(shown);
			for (const [name, selector, press] of OUTSIDE)
				toMark.set(name, {
					press,
					element: () => document.querySelector(selector),
				});
			markAll();
			await ready(shown);
		};
		void run();
	}, []);
	return (
		<Desktop packageId={packageId} defaultWindow="controls">
			<ClassicyWindow
				id="inactive"
				appId={APP}
				title="Inactive"
				header={<div style={{ height: 20 }} />}
				initialPosition={[40, 820]}
				initialSize={[1200, 180]}
				scrollable={false}
			>
				<div style={SHEET}>
					<Disclosures states={["closedInactive", "openInactive"]} />
					<ProgressBars inactive />
					{TAB_SIZES.map((size) => (
						<TabPane key={size} size={size} state={`${size}Disabled`} />
					))}
				</div>
			</ClassicyWindow>
			{/* Before the controls, which a first press must not only bring up. */}
			<SmallBarsWindow />
			<ClassicyWindow
				id="controls"
				appId={APP}
				title="Controls"
				header={<div style={{ height: 20 }} />}
				initialPosition={[40, 40]}
				initialSize={[1500, 740]}
				scrollable={false}
			>
				<div style={SHEET}>
					<Buttons />
					<BevelButtons />
					<SmallControls />
					<ScrollBars />
					<Sliders />
					<ProgressBars />
					<Tabs />
					<Lists />
					<Menus />
				</div>
			</ClassicyWindow>
		</Desktop>
	);
}

// ---- show=fills -----------------------------------------------------------

/** An opaque picture as a `url()`. */
function urlOf({ width, height, data }: Image): string {
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const pixels = new ImageData(new Uint8ClampedArray(data), width, height);
	canvas.getContext("2d")?.putImageData(pixels, 0, 0);
	return `url("${canvas.toDataURL()}")`;
}

function FillsPage() {
	const page = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (page.current) void ready(page.current);
	}, []);
	return (
		<div ref={page}>
			{CHECK_FILLS.map(({ name, fill, axis, length }, i) => (
				<div
					key={name}
					data-check={name}
					style={{
						position: "absolute",
						left: 10 + 60 * (i % 12),
						top: 10 + 60 * Math.floor(i / 12),
						width: axis === "x" ? length : FILL_THICKNESS,
						height: axis === "x" ? FILL_THICKNESS : length,
						background: fillLayer(fill, urlOf(fill.image), axis),
						imageRendering: "pixelated",
					}}
				/>
			))}
		</div>
	);
}

async function pageOf(show: string | null) {
	if (show === "fills") return <FillsPage />;
	// One of the two only, so that a page never holds both sheets.
	const { appearancePackageId }: { appearancePackageId: string } =
		query.get("inherited") === "off"
			? // @ts-expect-error The Vite config gives the name its path.
				await import("converted-package-bare")
			: // @ts-expect-error The same.
				await import("converted-package");
	registerApp({ id: APP, description: "What the browser checks shoot." });
	return show === "controls" ? (
		<ControlsPage packageId={appearancePackageId} />
	) : (
		<WindowPage packageId={appearancePackageId} />
	);
}

const root = document.getElementById("root");
if (root) createRoot(root).render(await pageOf(query.get("show")));
