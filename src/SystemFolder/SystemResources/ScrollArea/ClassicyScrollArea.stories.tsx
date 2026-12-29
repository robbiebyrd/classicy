import { desktopParameters, StoryApp } from "@sb/helpers";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, useEffect, useRef } from "react";
import { useAppManagerDispatch } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import { ClassicyScrollArea } from "./ClassicyScrollArea";

/**
 * An area that scrolls, with Classicy's own scroll bars. Use it around content
 * taller or wider than the space it has.
 *
 * The content scrolls as the browser scrolls it, so the wheel, the keyboard
 * and touch all work. Only the bars are drawn by the Appearance Package, each
 * in its own style.
 */
const meta = {
	title: "Controls/ScrollArea",
	component: ClassicyScrollArea,
	// An object literal with a `docs` literal: Storybook writes the comment
	// above into `parameters.docs.description`, and a `parameters` or a
	// `docs` that is not a literal is replaced, not merged
	// (StoryMetaParameters.repo.test.ts).
	parameters: { ...desktopParameters, docs: { ...desktopParameters.docs } },
} satisfies Meta<typeof ClassicyScrollArea>;

export default meta;
// The stories draw the areas themselves in `render` and ignore the args.
type Story = StoryObj<typeof ClassicyScrollArea>;

const captionStyle = {
	margin: "0 0 4px",
	fontFamily: "var(--body-font), sans-serif",
	fontSize: "var(--body-font-size)",
} as const;

/** Content exactly `width` x `height`, lined so scrolling shows. */
const Sheet = ({ width, height }: { width: number; height: number }) => (
	<div
		style={{
			width,
			height,
			padding: 8,
			boxSizing: "border-box",
			overflow: "hidden",
			whiteSpace: "nowrap",
			fontFamily: "var(--body-font), sans-serif",
			fontSize: "var(--body-font-size)",
		}}
	>
		{Array.from({ length: Math.floor(height / 16) - 1 }, (_, i) => (
			// biome-ignore lint/suspicious/noArrayIndexKey: static filler rows
			<div key={i}>{`Line ${i + 1}. `.repeat(6)}</div>
		))}
	</div>
);

/** One labeled area, scrolled to the middle of its content when asked. */
function Area({
	caption,
	middle = false,
	...props
}: ComponentProps<typeof ClassicyScrollArea> & {
	caption: string;
	middle?: boolean;
}) {
	const viewport = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const el = viewport.current;
		if (!middle || !el) return;
		el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
		el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
	}, [middle]);
	return (
		<div>
			<p style={captionStyle}>{caption}</p>
			<ClassicyScrollArea
				viewportRef={viewport}
				style={{ width: 200, height: 120 }}
				{...props}
			/>
		</div>
	);
}

/**
 * Every state a package draws, in one window: both bars and their corner,
 * one bar, `fits` (bars kept with `"always"` though nothing overflows: no
 * thumb) and `inactive` (as in a window behind the active one).
 */
const States = () => (
	<StoryApp id="storybook.app" name="Storybook">
		<ClassicyWindow
			id="scroll-areas"
			appId="storybook.app"
			title="Scroll Areas"
			initialSize={[470, 340]}
			initialPosition={[40, 40]}
			scrollable={false}
		>
			<div
				style={{
					display: "grid",
					gridTemplateColumns: "auto auto",
					gap: 16,
					padding: 12,
				}}
			>
				<Area caption="Both bars, scrolled halfway" middle>
					<Sheet width={420} height={320} />
				</Area>
				<Area caption="One bar">
					<Sheet width={180} height={320} />
				</Area>
				<Area caption="Fits" vertical="always" horizontal="always">
					<Sheet width={150} height={80} />
				</Area>
				<Area caption="Inactive" inactive middle>
					<Sheet width={420} height={320} />
				</Area>
			</div>
		</ClassicyWindow>
	</StoryApp>
);

/**
 * Every state a package draws, in one window: both bars and their corner, one
 * bar alone, bars kept though the content fits, and the bars of a window
 * behind the active one.
 */
export const Default: Story = { render: () => <States /> };

/** Turns Smart Scrolling off for the story: the arrows at either end. */
function SplitArrowsScene() {
	const dispatch = useAppManagerDispatch();
	useEffect(() => {
		dispatch({
			type: "ClassicyDesktopSetSmartScrolling",
			smartScrolling: false,
		});
	}, [dispatch]);
	return <States />;
}

/**
 * The same areas with Smart Scrolling off ("One at each end" in the
 * Appearance Manager's Themes tab): each bar's arrows split to its ends, as
 * the browser drew them.
 */
export const SplitArrows: Story = { render: () => <SplitArrowsScene /> };

/**
 * Small bars (`smallBars`) beside normal ones, both areas overflowing both
 * ways. A utility window's bars are small by default, with every area inside
 * it, and any window sets its own with `scrollBarSize`. A package without
 * `scrollBar.small` in its layout draws the bars it always drew, so there the
 * two areas look the same.
 */
export const SmallBars: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="small-scroll-bars"
				appId="storybook.app"
				title="Small Scroll Bars"
				initialSize={[470, 180]}
				initialPosition={[40, 40]}
				scrollable={false}
			>
				<div
					style={{
						display: "grid",
						gridTemplateColumns: "auto auto",
						gap: 16,
						padding: 12,
					}}
				>
					<Area caption="Small bars" smallBars middle>
						<Sheet width={420} height={320} />
					</Area>
					<Area caption="Normal bars" middle>
						<Sheet width={420} height={320} />
					</Area>
				</div>
			</ClassicyWindow>
		</StoryApp>
	),
};

/** Chooses a pair of scroll arrows at each end for the story. */
function DoubleArrowsScene() {
	const dispatch = useAppManagerDispatch();
	useEffect(() => {
		dispatch({ type: "ClassicyDesktopSetScrollArrows", arrows: "double" });
	}, [dispatch]);
	return <States />;
}

/**
 * The same areas with a pair of arrows chosen for each end of a bar. Only a
 * package whose `scrollBar.arrows` lists `double` draws the pair, and none of
 * the three shipped packages does; each draws the first layout it has
 * instead, and the choice stays stored. So Platinum shows both arrows at one
 * end, and System 7 and Windows 98 show one arrow at each end.
 */
export const DoubleArrows: Story = { render: () => <DoubleArrowsScene /> };
