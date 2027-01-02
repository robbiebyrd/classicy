import {
	appearanceHooksParameters,
	ClassicyAppearanceProbe,
} from "@sb/ClassicyAppearanceProbe";
import { desktopParameters, StoryApp } from "@sb/helpers";
import { mirroredParameters } from "@sb/mirrored";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef } from "react";
import { fn } from "storybook/test";
import { ClassicyButton } from "@/SystemFolder/SystemResources/Button/ClassicyButton";
import { ClassicyCheckbox } from "@/SystemFolder/SystemResources/Checkbox/ClassicyCheckbox";
import { ClassicyPlacard } from "@/SystemFolder/SystemResources/Placard/ClassicyPlacard";
import { ClassicyWindow } from "./ClassicyWindow";

/**
 * A window: the frame an app shows its content in, with a title bar, the boxes
 * that close, zoom and collapse it, scroll bars and a size box. Use it for
 * every app window and dialog; a `ClassicyApp` holds one or more.
 *
 * Each Appearance Package draws the frame and arranges its boxes in its own
 * way. Platinum has the close box at the left and the zoom and collapse boxes
 * at the right. Windows 98 has Minimize, Maximize and Close at the right.
 */
const meta = {
	title: "Desktop/Window",
	component: ClassicyWindow,
	// An object literal with a `docs` literal: Storybook writes the comment
	// above into `parameters.docs.description`, and a `parameters` or a
	// `docs` that is not a literal is replaced, not merged
	// (StoryMetaParameters.repo.test.ts).
	parameters: { ...desktopParameters, docs: { ...desktopParameters.docs } },
} satisfies Meta<typeof ClassicyWindow>;

export default meta;
// Every story here draws the component itself in `render` and ignores the
// args, so the stories are typed against the component (every arg optional),
// not `typeof meta`, which would demand its required props as story args.
type Story = StoryObj<typeof ClassicyWindow>;

/**
 * A standard document window: close box on the left, zoom and collapse boxes on
 * the right, a draggable frame and a grow box. Drag, resize, collapse and zoom
 * it to hear the window sounds; its geometry lives in the window manager store.
 */
export const Default: Story = {
	render: () => <DefaultWindowStory />,
};

/** The `Default` story's window, also rendered by `AppearanceHooks`. */
function DefaultWindowStory() {
	return (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="default"
				appId="storybook.app"
				title="Untitled Document"
				initialSize={[440, 300]}
				initialPosition={[80, 60]}
			>
				<p style={{ padding: "1em" }}>
					A resizable, movable, collapsable Platinum window.
				</p>
			</ClassicyWindow>
		</StoryApp>
	);
}

/**
 * The minimal modal dialog: `modal` portals the window above an input-blocking
 * scrim, traps Tab focus and drops the zoom box. Escape or Command-period
 * closes it because it is `closable`.
 */
export const Modal: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="modal"
				appId="storybook.app"
				title="Alert"
				modal={true}
				closable={true}
				resizable={false}
				initialSize={[320, 140]}
				initialPosition={["center", "center"]}
			>
				<p style={{ padding: "1em" }}>This is a modal dialog window.</p>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * `resizable={false}` and `zoomable={false}` remove the grow box and zoom box,
 * for windows whose layout has one right size. A non-resizable window always
 * opens at `initialSize`, ignoring any persisted size.
 */
export const FixedSize: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="fixed"
				appId="storybook.app"
				title="Fixed Palette"
				resizable={false}
				zoomable={false}
				initialSize={[260, 180]}
				initialPosition={[120, 90]}
			>
				<p style={{ padding: "1em" }}>Not resizable, not zoomable.</p>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * A utility window, as a tool palette is (#205). `windowType="utility"` swaps
 * the document title bar for a tool palette's drag region: under Platinum,
 * crosshatch where a document's bar has pinstripes. The narrow frame on every
 * side is a drag handle too.
 */
export const Utility: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="utility"
				appId="storybook.app"
				title="Tools"
				windowType="utility"
				zoomable={false}
				initialSize={[120, 240]}
				initialPosition={[140, 90]}
			>
				<div
					style={{
						display: "grid",
						gridTemplateColumns: "1fr 1fr",
						gap: 2,
						padding: 4,
					}}
				>
					{["▲", "●", "◆", "■", "✕", "＋", "▬", "A"].map((glyph) => (
						<div
							key={glyph}
							style={{
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								height: 44,
								fontSize: 22,
								border: "1px solid var(--color-system-05)",
								background: "var(--color-system-02)",
							}}
						>
							{glyph}
						</div>
					))}
				</div>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * A utility window with its title bar down its left side:
 * `titleBarSide="left"`. The close box is at the top of the bar, the zoom and
 * collapse boxes at its bottom, and the drag region between them has no title
 * text. Collapse it: it keeps its height and gives up its width.
 *
 * Under a package whose layout has no `window.sideTitleBar`, the same window
 * draws its bar on top.
 */
export const UtilitySideTitleBar: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="utility-side-title-bar"
				appId="storybook.app"
				title="Tools"
				windowType="utility"
				titleBarSide="left"
				initialSize={[180, 100]}
				minimumSize={[120, 0]}
				idealSize={[260, 160]}
				initialPosition={[140, 90]}
			>
				<div style={{ padding: "0.5em" }}>
					<ClassicyCheckbox id="side-show-grid" label="Show Grid" checked />
					<ClassicyCheckbox id="side-snap-to-grid" label="Snap to Grid" />
					<ClassicyButton onClickFunc={fn()}>Align</ClassicyButton>
				</div>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * A utility palette with `alwaysOnTop`. Unlike the plain Utility story, this
 * palette stays in the floating band (z-index 350) even when its owning app is
 * backgrounded. It floats above other apps' windows, but still below error
 * modals.
 */
export const UtilityAlwaysOnTop: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="utility-always-on-top"
				appId="storybook.app"
				title="Tools"
				windowType="utility"
				alwaysOnTop
				zoomable={false}
				initialSize={[120, 240]}
				initialPosition={[140, 90]}
			>
				<div
					style={{
						display: "grid",
						gridTemplateColumns: "1fr 1fr",
						gap: 2,
						padding: 4,
					}}
				>
					{["▲", "●", "◆", "■", "✕", "＋", "▬", "A"].map((glyph) => (
						<div
							key={glyph}
							style={{
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								height: 44,
								fontSize: 22,
								border: "1px solid var(--color-system-05)",
								background: "var(--color-system-02)",
							}}
						>
							{glyph}
						</div>
					))}
				</div>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * A list view's header (#183). `headerVariant="list"` removes the beveled
 * bottom separator, so the header reads as a strip of column headings.
 */
export const ListHeader: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="list-header"
				appId="storybook.app"
				title="Documents"
				headerVariant="list"
				initialSize={[420, 260]}
				initialPosition={[90, 70]}
				header={
					<div style={{ display: "flex", gap: "2em", padding: "0 1em" }}>
						<span>Name</span>
						<span>Date Modified</span>
						<span>Size</span>
					</div>
				}
			>
				<p style={{ padding: "1em" }}>
					List-view column header (no bottom line).
				</p>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * A modeless dialog (#203, #202). `contentFrame` draws a 2px active/inactive
 * frame around the window body. Modeless dialogs coexist with other windows,
 * so this is a plain (non-modal) window with the framed body.
 */
export const ModelessDialog: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="modeless"
				appId="storybook.app"
				title="Find"
				contentFrame={true}
				resizable={false}
				scrollable={false}
				initialSize={[320, 160]}
				initialPosition={[120, 90]}
			>
				<p style={{ padding: "1em" }}>
					A modeless dialog with a 2px content-region frame.
				</p>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * A movable modal dialog (#194). `modal` without `type="error"` stays
 * draggable and (per HIG) shows no zoom box. It traps Tab focus, renders an
 * input-blocking scrim (clicking outside beeps), and dismisses on Escape /
 * Command-period.
 */
export const MovableModal: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="movable-modal"
				appId="storybook.app"
				title="Save Changes"
				modal={true}
				closable={true}
				resizable={false}
				initialSize={[340, 150]}
				initialPosition={["center", "center"]}
			>
				<p style={{ padding: "1em" }}>
					Movable modal: drag the title bar, Escape to dismiss, outside-click
					beeps.
				</p>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * A fixed (non-movable) modal alert (#197). `modal` with `type="error"` cannot
 * be dragged and shows the red error frame; the scrim blocks and beeps on
 * outside clicks.
 */
export const FixedModal: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="fixed-modal"
				appId="storybook.app"
				title="Error"
				modal={true}
				type="error"
				closable={true}
				resizable={false}
				initialSize={[320, 140]}
				initialPosition={["center", "center"]}
			>
				<p style={{ padding: "1em" }}>A fixed, non-movable modal alert.</p>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * A fixed modal dialog that is not an alert (HIGOS8 p.60's non-movable modal
 * dialog box; System 7's Standard File, Print, Page Setup). `modal` +
 * `movable={false}` cannot be dragged, does not beep when it opens, has no red
 * frame and stacks with the other dialogs.
 *
 * Both packages draw it with no title bar (figure 3-3): Platinum shows its
 * items on one placard-like face inside the window frame. With no title bar
 * there is no close or collapse box or icon to show, so the story turns them
 * off (Escape then beeps).
 */
export const FixedDialog: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="fixed-dialog"
				appId="storybook.app"
				title="Page Setup"
				modal={true}
				movable={false}
				closable={false}
				collapsable={false}
				hideIcon={true}
				resizable={false}
				initialSize={[320, 140]}
				initialPosition={["center", "center"]}
			>
				<p style={{ padding: "1em" }}>
					A fixed modal dialog: no drag, no beep, no red frame.
				</p>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * Zoom modes (#208). `zoomMode` controls whether the zoom box grows both axes
 * (`full`), only the width (`horizontal`), or only the height (`vertical`).
 * The user's pre-zoom rect is remembered and restored on un-zoom; click the
 * zoom box again to return to it.
 *
 * Under Platinum this window's zoom box shows one line down it; the other
 * packages draw one zoom box, whatever the direction.
 */
export const HorizontalZoom: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="hzoom"
				appId="storybook.app"
				title="Wide Zoom"
				zoomMode="horizontal"
				initialSize={[320, 220]}
				initialPosition={[100, 90]}
			>
				<p style={{ padding: "1em" }}>
					Click the zoom box: this window grows horizontally only.
				</p>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * A window that zooms only in height (`zoomMode="vertical"`). Click the zoom
 * box again to return to the size it had.
 *
 * Under Platinum this window's zoom box shows one line across it; the other
 * packages draw one zoom box, whatever the direction.
 */
export const VerticalZoom: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="vzoom"
				appId="storybook.app"
				title="Tall Zoom"
				zoomMode="vertical"
				initialSize={[320, 220]}
				initialPosition={[100, 90]}
			>
				<p style={{ padding: "1em" }}>
					Click the zoom box: this window grows vertically only.
				</p>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * A window with a placard in the bottom-left status region, to the left of the
 * horizontal scroll bar (#196). Here the placard is a magnification pop-up (a
 * `menuItems` placard), as commonly seen in Mac OS 8 document windows.
 */
export const WithPlacard: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="placard"
				appId="storybook.app"
				title="Untitled Document"
				initialSize={[440, 300]}
				initialPosition={[80, 60]}
				placard={
					<ClassicyPlacard
						menuItems={[
							{ id: "50", title: "50%" },
							{ id: "100", title: "100%" },
							{ id: "200", title: "200%" },
							{ id: "fit", title: "Fit in Window" },
						]}
						onSelect={(id) => console.log("magnification:", id)}
					>
						100%
					</ClassicyPlacard>
				}
			>
				<p style={{ padding: "1em" }}>
					A Platinum window with a magnification placard pinned to the
					bottom-left, left of the horizontal scroll bar.
				</p>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * Content that fits: a scrollable window draws no scroll bars until something
 * overflows, and the grow box sits over the content's corner. Resize it
 * smaller than the text to watch both bars appear.
 */
export const ScrollFits: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="scrollfits"
				appId="storybook.app"
				title="Fits"
				initialSize={[320, 200]}
				initialPosition={[80, 60]}
			>
				<div style={{ padding: "1em" }}>
					Short content — no scroll bars until the window is made smaller than
					this text.
				</div>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * Vertical-only scroll in a resizable window: the vertical scroll bar runs the
 * full height and its bottom arrow sits next to the grow box. Used to verify the
 * Smart Scrolling end-arrow clears the resizer.
 */
export const ScrollVertical: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="scrollv"
				appId="storybook.app"
				title="Vertical Scroll"
				initialSize={[260, 220]}
				initialPosition={[80, 60]}
			>
				<div style={{ width: 180, height: 900, padding: "1em" }}>
					Tall content — vertical scroll bar only.
				</div>
			</ClassicyWindow>
		</StoryApp>
	),
};

/** Both-axes scroll in a resizable window (vertical + horizontal + corner). */
export const ScrollBoth: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="scrollb"
				appId="storybook.app"
				title="Both Scroll"
				initialSize={[320, 240]}
				initialPosition={[80, 60]}
			>
				<div style={{ width: 900, height: 900, padding: "1em" }}>
					Large content — both scroll bars and the grow-box corner.
				</div>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * A full zoom to the window's "standard state" (#208, HIGOS8 p.104).
 * `idealSize` is a content-box size, like `initialSize`. The zoom box toggles
 * between it (clamped to the desktop) and the user's own size, rather than
 * maximizing to fill the screen.
 */
export const IdealSizeZoom: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="ideal-zoom"
				appId="storybook.app"
				title="Ideal Size"
				initialSize={[260, 160]}
				minimumSize={[200, 0]}
				idealSize={[520, 320]}
				initialPosition={[80, 60]}
			>
				<p style={{ padding: "1em" }}>
					Click the zoom box: the window zooms to its 520 × 320 ideal size, then
					back to this one.
				</p>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * The screen-filling standard state: `idealSize={["100%", "100%"]}` is the
 * whole room a zoom fills (the desktop under its menu bar, three pixels in,
 * the window's frame and shadow counted), for a window whose contents fill
 * it, as SimpleText's text editor does (Mac OS 8.5's SimpleText zooms to
 * fill the screen). `bin/check-window-caps.ts` zooms it.
 */
export const FillZoom: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="fill-zoom"
				appId="storybook.app"
				title="Fill"
				initialSize={[260, 160]}
				idealSize={["100%", "100%"]}
				initialPosition={[80, 60]}
			>
				<p style={{ padding: "1em" }}>
					Click the zoom box: the window fills the desktop, three pixels in.
				</p>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * Two windows opened at the menu bar's band, taller than the desktop: one of
 * a fixed size, as About This Computer is, and one sized by its contents.
 * Their caps keep each frame, shadow and grow box inside the desktop, three
 * pixels from its bottom, however short the desktop.
 * `bin/check-window-caps.ts` measures them.
 */
export const OpenedAtTheBand: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="band-fixed"
				appId="storybook.app"
				title="Fixed Size"
				initialSize={[240, 2000]}
				initialPosition={[20, "top"]}
			>
				<p style={{ padding: "1em" }}>A fixed size taller than the desktop.</p>
			</ClassicyWindow>
			<ClassicyWindow
				id="band-auto"
				appId="storybook.app"
				title="Sized by Its Contents"
				initialSize={[240, 0]}
				initialPosition={[300, "top"]}
			>
				<div style={{ height: 2000, padding: "1em" }}>
					Contents taller than the desktop.
				</div>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * Windows opened below the menu bar's band (at 50 px down), each larger than a
 * small desktop's room there:
 *
 * - one of a fixed size taller than the desktop;
 * - one sized by contents taller than the desktop;
 * - one wider than the room right of where it opens (the Appearance control
 *   panel's place and width).
 *
 * Each frame, shadow and grow box is kept on the desktop, three pixels from
 * its right and bottom. The place is moved in as far as the room allows, and
 * what still does not fit is drawn at the room left from the window's place.
 * `bin/check-window-caps.ts` measures them.
 */
export const OpenedBelowTheBand: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="below-fixed"
				appId="storybook.app"
				title="Fixed Size"
				initialSize={[200, 2000]}
				initialPosition={[20, 50]}
			>
				<p style={{ padding: "1em" }}>A fixed size taller than the desktop.</p>
			</ClassicyWindow>
			<ClassicyWindow
				id="below-auto"
				appId="storybook.app"
				title="Sized by Its Contents"
				initialSize={[200, 0]}
				initialPosition={[240, 50]}
			>
				<div style={{ height: 2000, padding: "1em" }}>
					Contents taller than the desktop.
				</div>
			</ClassicyWindow>
			<ClassicyWindow
				id="below-wide"
				appId="storybook.app"
				title="Wider Than the Room"
				initialSize={[480, 0]}
				initialPosition={[300, 50]}
			>
				<div style={{ height: 120, padding: "1em" }}>
					Wider than the room right of where it opens.
				</div>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * A window-level `contextMenu`. Right-clicking anywhere in the window focuses
 * it and opens this menu, with the HIG's Help item placed first. A
 * `ClassicyContextualMenuTarget` inside the window would win over it, and the
 * app's `contextMenu` is the fallback when a window has none.
 */
export const WithContextMenu: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="context-menu"
				appId="storybook.app"
				title="Right-Click Me"
				initialSize={[360, 200]}
				initialPosition={[80, 60]}
				contextMenu={[
					{ id: "get-info", title: "Get Info", onClickFunc: fn() },
					{ id: "spacer" },
					{ id: "close-window", title: "Close Window", onClickFunc: fn() },
				]}
			>
				<p style={{ padding: "1em" }}>
					Right-click inside this window for its contextual menu.
				</p>
			</ClassicyWindow>
		</StoryApp>
	),
};

const CloseVetoWindow = () => {
	const allowCloseRef = useRef(false);
	return (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="close-veto"
				appId="storybook.app"
				title="Unsaved Changes"
				initialSize={[360, 160]}
				initialPosition={[80, 60]}
				onBeforeClose={() => allowCloseRef.current}
			>
				<div style={{ padding: "1em" }}>
					<ClassicyCheckbox
						id="allow-close"
						label="Allow this window to close"
						onClickFunc={(checked) => {
							allowCloseRef.current = checked;
						}}
					/>
				</div>
			</ClassicyWindow>
		</StoryApp>
	);
};

/**
 * `onBeforeClose` vetoes a close (#236). The close box does nothing until the
 * checkbox is ticked, because the hook returns `false`; a vetoed close plays
 * no sound and dispatches nothing. Return a promise to ask the user first.
 */
export const CloseVeto: Story = {
	render: () => <CloseVetoWindow />,
};

/**
 * The Appearance Package hook surface, under the Storybook probe package:
 * every root `decorate()` reaches is outlined (green while pressed), and every
 * event the component emits is logged in the Actions panel.
 *
 * It renders a fixed tree and takes no args.
 */
export const AppearanceHooks: StoryObj<Record<string, never>> = {
	render: () => (
		<ClassicyAppearanceProbe>
			<DefaultWindowStory />
		</ClassicyAppearanceProbe>
	),
	parameters: appearanceHooksParameters("600px"),
};

/**
 * `Default` under the Storybook-only `mirrored` Appearance Package, which
 * rearranges the window by CSS `order` and its `layout` alone: the close box
 * at the right, zoom and collapse at the left, the title's stripes hidden and
 * the grow box (`window.growBoxCorner: "bottom-left"`) in the lower-left
 * corner, its edges drawn on its content side. Dragging the grip resizes from
 * that corner, keeping the top-right corner fixed. The grip art itself is
 * Platinum's, not mirrored.
 */
export const Mirrored: Story = {
	...Default,
	parameters: mirroredParameters,
};
