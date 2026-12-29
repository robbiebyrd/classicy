import "./ClassicyScrollArea.scss";
import classNames from "classnames";
import {
	type CSSProperties,
	forwardRef,
	type HTMLAttributes,
	type KeyboardEvent as ReactKeyboardEvent,
	type MouseEvent as ReactMouseEvent,
	type ReactNode,
	type Ref,
	type RefObject,
	type UIEvent,
	type UIEventHandler,
	useCallback,
	useContext,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import { classicyStateClasses } from "@/Appearance/vocabulary/ClassicyVocabulary";
import { readClassicyThemeVar } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetricReader";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { onClassicyPointerStreamLost } from "@/SystemFolder/SystemResources/File/ClassicyPointerStreamLost.internal";
import { useClassicyPressRepeat } from "@/SystemFolder/SystemResources/LittleArrows/useClassicyPressRepeat.internal";
import { isClassicyPaintOnlyStyleChange } from "@/SystemFolder/SystemResources/Utils/ClassicyPaintOnlyStyle.internal";
import { ClassicyWindowActiveContext } from "@/SystemFolder/SystemResources/Window/ClassicyWindowActiveContext";
import {
	ClassicyScrollAreaHeadContext,
	type ClassicyScrollAreaHeadSlot,
} from "./ClassicyScrollAreaHead.internal";
import {
	CLASSICY_SCROLL_LINE_STEP,
	type ClassicyScrollAxisEnds,
	type ClassicyScrollAxisMetrics,
	type ClassicyScrollBarPolicy,
	type ClassicyScrollBarsShown,
	type ClassicyScrollThumb,
	classicyScrollAxisEnds,
	classicyScrollAxisFits,
	classicyScrollPositionForThumb,
	computeClassicyScrollBars,
	computeClassicyScrollThumb,
} from "./ClassicyScrollAreaMetrics";
import {
	classicyScrollArrowsChoice,
	resolveClassicyScrollArrows,
} from "./ClassicyScrollArrows";
import { ClassicySmallScrollBarsContext } from "./ClassicyScrollBarSize.internal";
import { useClassicyScrollPatternOrigin } from "./ClassicyScrollPatternOrigin.internal";
import { registerClassicyScrollViewport } from "./ClassicyScrollViewportRegistry.internal";

/** The distance one press of a scroll arrow scrolls, when not given. */
const DEFAULT_LINE_STEP = CLASSICY_SCROLL_LINE_STEP;

export type ClassicyScrollBarOrientation = "vertical" | "horizontal";

/** How dragging the thumb scrolls: the package's `layout.scrollBar.thumbDrag`. */
type ClassicyScrollThumbDrag = "live" | "onRelease";

/**
 * Whether a live thumb drag snaps back (`layout.scrollBar.liveSnapBack`),
 * and the snap-back distance's multiples of the bar's thickness across and
 * along it (`snapBackScale`), for a theme that sets no distance of its own.
 */
type ClassicyScrollSnapBack = { live: boolean; across: number; along: number };

// The theme variable an on-release package sets for how far the pointer may
// stray from the bar before the drag outline snaps back (System 7's
// `scrollBar.snapBack` knob). Unset, it is the bar's own thickness, "the
// width of the scroll box" (HIG7 p.165), times the package's
// `layout.scrollBar.snapBackScale` across and along the bar.
const SNAP_BACK_VAR = "--scroll-bar-snap-back";

export interface ClassicyScrollAreaProps
	extends Omit<HTMLAttributes<HTMLDivElement>, "onScroll"> {
	children?: ReactNode;
	/** When the vertical bar is drawn. Defaults to `"auto"`. */
	vertical?: ClassicyScrollBarPolicy;
	/** When the horizontal bar is drawn. Defaults to `"auto"`. */
	horizontal?: ClassicyScrollBarPolicy;
	/**
	 * Draw both bars whenever either is drawn, the axis that fits showing an
	 * empty track (Mac OS 8's document window). Defaults to `false`.
	 */
	pairBars?: boolean;
	/**
	 * Draw small bars, in this area and in every one inside it. It can ask
	 * for small bars and cannot ask for normal ones: an area inside a small
	 * window (`scrollBarSize`) or a small area is small whatever this says.
	 * A package without `layout.scrollBar.small` ignores it. Defaults to
	 * `false`.
	 */
	smallBars?: boolean;
	/**
	 * `false` clips the content instead of scrolling it, with no bars.
	 * Defaults to `true`.
	 */
	scrollable?: boolean;
	/**
	 * Draw the bars inactive. Defaults to the state of the `ClassicyWindow`
	 * the area is drawn in (inactive when that window is), else `false`.
	 */
	inactive?: boolean;
	/** Pixels one press of an arrow scrolls. Defaults to 16. */
	lineStep?: number;
	/**
	 * The scrolling element (the viewport), for the caller's own reads: the
	 * area's `<div>`, or the element `renderViewport` puts its `ref` on (a
	 * `<textarea>`).
	 */
	viewportRef?: Ref<HTMLElement>;
	/** Extra class names on the viewport. */
	viewportClassName?: string;
	/** Attributes and handlers for the viewport (role, tabIndex, aria-*). */
	viewportProps?: HTMLAttributes<HTMLDivElement>;
	/** The viewport's scroll events. */
	onScroll?: HTMLAttributes<HTMLDivElement>["onScroll"];
	/**
	 * Called with whether the content overflows the viewport on each axis
	 * (by more than a pixel, which absorbs sub-pixel rounding), once measured
	 * and whenever that changes. `ClassicyWindow` decides its bars from it.
	 */
	onOverflowChange?: (overflow: ClassicyScrollBarsShown) => void;
	/**
	 * A scroller of the caller's own as the viewport, in place of the area's
	 * `<div>` (a `<textarea>`, which scrolls its own text). It is handed the
	 * viewport's ref, class name and scroll handler to put on that element;
	 * `children`, `viewportClassName` and `viewportProps` are not used.
	 */
	renderViewport?: (viewport: ClassicyScrollAreaViewportProps) => ReactNode;
	/**
	 * Content above the viewport and the vertical bar, the area's full
	 * width (over the bar's column), scrolled sideways with the viewport:
	 * the head (`classicyScrollAreaHead`), which the vertical bar starts
	 * under. A list's column titles, as a package that draws them above the
	 * list places them. The area also draws a head while a descendant asks
	 * for one, to portal into. None by default.
	 */
	head?: ReactNode;
	/**
	 * Called with whether the area draws a head, once and on each change,
	 * and with `false` when it unmounts while drawing one.
	 */
	onHeadChange?: (present: boolean) => void;
	/**
	 * Controls drawn inside a bar, past its arrows, taking their length
	 * from the bar (WIG Ch.6 "Placing Adjacent Controls", p.92): a split
	 * view's split box. Per bar, `start` goes before the start arrow (above
	 * the up arrow, left of the left arrow) and `end` after the end arrow,
	 * each in a `scroll-accessory-start` or `scroll-accessory-end` part.
	 * Drawn only while the bar is (its policy decides); none by default.
	 */
	barAccessories?: Partial<
		Record<ClassicyScrollBarOrientation, ClassicyScrollBarAccessories>
	>;
	/**
	 * Where the viewport starts scrolled, `[scrollLeft, scrollTop]` in
	 * pixels: a window's view state put back (`useClassicyWindowViewState`,
	 * under a package's `layout.window.restoreViewState`). Read when the
	 * area mounts; finite, non-negative values only. While the content is
	 * not yet long enough to reach it (a list still filling) it is tried
	 * again as the content grows, until it is reached, the user scrolls or
	 * presses in the area, or two seconds pass. None by default: the
	 * viewport starts at the top left.
	 */
	initialScroll?: [number, number];
	/**
	 * Called with the viewport's `[scrollLeft, scrollTop]` once scrolling
	 * ends (no scroll event for 200 ms), when it differs from the last value
	 * reported (or `initialScroll`), and once more if the area unmounts
	 * while a report is due; never for `initialScroll` being put back. A
	 * window records it as its view state (`useClassicyWindowViewState`).
	 */
	onScrollSettled?: (scroll: [number, number]) => void;
}

/**
 * How long the viewport waits after its last scroll event before reporting
 * the offsets (`onScrollSettled`), in milliseconds.
 */
const SCROLL_SETTLE_MS = 200;
/**
 * How long a pending `initialScroll` keeps being tried as the content grows,
 * in milliseconds, before it is given up.
 */
const SCROLL_RESTORE_MS = 2000;

/** `value` when it is a pair of finite, non-negative offsets other than the origin. */
const classicyRestorableScroll = (value: unknown): [number, number] | null =>
	Array.isArray(value) &&
	value.length === 2 &&
	value.every((n) => typeof n === "number" && Number.isFinite(n) && n >= 0) &&
	(value[0] > 0 || value[1] > 0)
		? [value[0], value[1]]
		: null;

/** Controls at the ends of one bar (`barAccessories`). */
export type ClassicyScrollBarAccessories = {
	/** Before the start arrow: above the up arrow, left of the left arrow. */
	start?: ReactNode;
	/** After the end arrow: below the down arrow, right of the right arrow. */
	end?: ReactNode;
};

/** What `renderViewport` puts on its scroller. */
export type ClassicyScrollAreaViewportProps = {
	ref: (el: HTMLElement | null) => void;
	className: string;
	onScroll: UIEventHandler<HTMLElement>;
};

type Thumbs = Record<ClassicyScrollBarOrientation, ClassicyScrollThumb>;
type Ends = Record<ClassicyScrollBarOrientation, ClassicyScrollAxisEnds>;
type BarRefs = {
	bar: RefObject<HTMLDivElement | null>;
	track: RefObject<HTMLDivElement | null>;
	thumb: RefObject<HTMLDivElement | null>;
};

const NO_THUMB: ClassicyScrollThumb = { length: 0, offset: 0 };
// A node React draws something for (an accessory's part is left out for
// none).
const isDrawn = (node: ReactNode) =>
	node !== undefined && node !== null && node !== false;
// An axis not measured yet is taken to fit: at both of its ends.
const AT_BOTH_ENDS: ClassicyScrollAxisEnds = { start: true, end: true };

const setRef = <T,>(ref: Ref<T> | undefined, value: T | null) => {
	if (typeof ref === "function") ref(value);
	else if (ref) (ref as { current: T | null }).current = value;
};

const axisOf = (
	el: HTMLElement,
	orientation: ClassicyScrollBarOrientation,
): ClassicyScrollAxisMetrics =>
	orientation === "vertical"
		? {
				total: el.scrollHeight,
				visible: el.clientHeight,
				position: el.scrollTop,
			}
		: {
				total: el.scrollWidth,
				visible: el.clientWidth,
				position: el.scrollLeft,
			};

// The track's start and length along the bar. The thumb is the bar's child,
// not the track's, so it covers the track's whole box (as a browser's
// thumb covers its track's border); its offset is from the bar's start.
const trackOf = (
	refs: BarRefs,
	orientation: ClassicyScrollBarOrientation,
): { start: number; length: number } => {
	const track = refs.track.current;
	if (!track) return { start: 0, length: 0 };
	return orientation === "vertical"
		? { start: track.offsetTop, length: track.offsetHeight }
		: { start: track.offsetLeft, length: track.offsetWidth };
};

// A computed length in CSS pixels, or undefined for anything else (`none`,
// `auto`, a percentage of a box the bar does not measure).
const pxLength = (value: string): number | undefined => {
	const match = /^(-?\d*\.?\d+(?:e[-+]?\d+)?)px$/i.exec(value.trim());
	return match ? Number(match[1]) : undefined;
};

// The thumb's minimum and maximum lengths, from the package's stylesheet
// (min-height and max-height, or min-width and max-width, on the thumb
// part), so a package sets them as a browser's thumb takes its minimum. A
// maximum as long as the minimum fixes the thumb's length (System 7's
// scroll box). Only a pixel length counts: any other value leaves the
// limit unset (no minimum, no maximum).
const thumbLimitsOf = (
	refs: BarRefs,
	orientation: ClassicyScrollBarOrientation,
): { min: number; max: number } => {
	const thumb = refs.thumb.current;
	if (!thumb || typeof getComputedStyle === "undefined") {
		return { min: 0, max: Number.POSITIVE_INFINITY };
	}
	const style = getComputedStyle(thumb);
	const vertical = orientation === "vertical";
	const min = pxLength(vertical ? style.minHeight : style.minWidth);
	const max = pxLength(vertical ? style.maxHeight : style.maxWidth);
	return { min: min ?? 0, max: max ?? Number.POSITIVE_INFINITY };
};

/** The thumb for `axis` in its bar, within the package's limits. */
const thumbOf = (
	axis: ClassicyScrollAxisMetrics,
	trackLength: number,
	refs: BarRefs,
	orientation: ClassicyScrollBarOrientation,
) => {
	const { min, max } = thumbLimitsOf(refs, orientation);
	return computeClassicyScrollThumb(axis, trackLength, min, max);
};

const sameThumb = (a: ClassicyScrollThumb, b: ClassicyScrollThumb) =>
	a.length === b.length && a.offset === b.offset;

/**
 * Moves a bar (or the corner) onto the device-pixel grid. A browser draws
 * its scroll bars at whole device pixels however its box is placed; laid
 * out in the page, a bar can start at a fraction of one (a window's frame
 * ring is 4.8 px), and its gradients (the arrow glyphs, the thumb's grip)
 * would then rasterize a row off. The nudge (under half a pixel) is a
 * custom property the base stylesheet offsets the part by; it is measured
 * from where the part sits without it, so applying it never changes it.
 */
const snapClassicyScrollPart = (el: HTMLElement | null) => {
	if (!el || typeof window === "undefined") return;
	const ratio = window.devicePixelRatio || 1;
	const rect = el.getBoundingClientRect();
	const nudge = (natural: number) =>
		Math.round(natural * ratio) / ratio - natural;
	const natural = {
		"--classicy-scroll-snap-x": rect.left,
		"--classicy-scroll-snap-y": rect.top,
	};
	for (const [name, at] of Object.entries(natural)) {
		const current = Number.parseFloat(el.style.getPropertyValue(name)) || 0;
		const next = nudge(at - current);
		// Rounded to a 64th, the layout unit, so float noise never rewrites it.
		const value = `${Math.round(next * 64) / 64}px`;
		if (el.style.getPropertyValue(name) !== value) {
			el.style.setProperty(name, value);
		}
	}
};

/**
 * A scrolling area with Classicy's own scroll bars. The content scrolls in a
 * native scroll container (the viewport: wheel, keyboard, touch, text
 * selection and accessibility behave as the browser's do) whose own bars are
 * hidden; beside it Classicy draws each bar as parts an Appearance Package
 * styles, `data-classicy-part` `scrollbar` holding `scroll-arrow-start` (it
 * scrolls toward the start), `scroll-track`, `scroll-arrow-end` and
 * `scroll-thumb`, and `scroll-corner` where two bars meet. Arrangement is
 * CSS `order` on the arrows and track. When the arrow layout drawn
 * (`resolveClassicyScrollArrows`) is `"double"`, a bar has a pair of arrows
 * at each end: `scroll-arrow-end-twin` after the start arrow and
 * `scroll-arrow-start-twin` before the end arrow, each scrolling as the
 * arrow it is named for, and `pressed` and `disabled` with it. States:
 * `inactive` on the root and bars (the owning window is inactive), `fits` on
 * a bar whose axis has nothing to scroll (no thumb), `pressed` on a held
 * arrow or track, `dragging` on a dragged thumb, and `disabled` on an arrow
 * at the end of its travel: the start arrow while the axis is scrolled to 0,
 * the end arrow while it is at its maximum, both while the axis fits, from
 * the same measurement that sets `fits` and the thumb (so on every scroll).
 * The state exists for the Windows Interface Guidelines' rule that an
 * application disables the arrow toward where the content cannot scroll
 * (WIG Ch.6 "Scroll Arrows" (p.87): "When a window cannot be scrolled any
 * further in a particular direction, disable the scroll arrow corresponding
 * to that direction"; Ch.7 "List Boxes" (p.120), "Scroll Bars" (p.131)),
 * which the Windows 98 package draws embossed; it changes nothing the arrow
 * does (a press there scrolls nothing, as before), and Platinum and System
 * 7 read it not at all.
 *
 * An arrow press scrolls a line and repeats while held; a track press pages
 * toward the pointer and repeats until the thumb reaches it; dragging the
 * thumb scrolls in proportion, as it goes (Mac OS 8) or, when the package's
 * `layout.scrollBar.thumbDrag` is `"onRelease"` (System 7), on release: the
 * thumb stays put while a `scroll-drag-outline` part follows the pointer,
 * snapping back over the thumb (a release there scrolls nothing) while the
 * pointer is more than the theme's `--scroll-bar-snap-back` (else the bar's
 * thickness) from the bar; the keys and the wheel are held off meanwhile,
 * and Escape cancels it. A live drag snaps back the same way when the
 * package's `layout.scrollBar.liveSnapBack` is set (Windows, WIG Ch.6
 * "Scroll Box", p.89): past that distance the content returns to where the
 * drag started, and follows again when the pointer comes back. The
 * distance where the theme sets none is the bar's thickness times
 * `layout.scrollBar.snapBackScale`, across and along the bar. A lost
 * pointer stream ends any of them (an on-release drag scrolling nothing).
 * `barAccessories` puts controls inside a bar past its arrows (a split
 * view's split box). The
 * bars are `aria-hidden` and never take focus: the viewport is the
 * scrollable region assistive technology and the keyboard use, as with a
 * native scroll bar. The viewport is registered for a file drag, which
 * scrolls it by a line at a time while the pointer is within a line of
 * its edge (`startClassicyFileDrag`).
 */
export const ClassicyScrollArea = forwardRef<
	HTMLDivElement,
	ClassicyScrollAreaProps
>(function ClassicyScrollArea(
	{
		children,
		vertical = "auto",
		horizontal = "auto",
		pairBars = false,
		smallBars = false,
		scrollable = true,
		inactive,
		lineStep = DEFAULT_LINE_STEP,
		viewportRef,
		viewportClassName,
		viewportProps,
		onScroll,
		onOverflowChange,
		renderViewport,
		head,
		onHeadChange,
		barAccessories,
		initialScroll,
		onScrollSettled,
		className,
		style,
		...rootProps
	},
	ref,
) {
	const windowActive = useContext(ClassicyWindowActiveContext);
	const scrollBarLayout = useClassicyAppearanceLayout().scrollBar;
	const thumbDrag: ClassicyScrollThumbDrag =
		scrollBarLayout?.thumbDrag ?? "live";
	const snapBack: ClassicyScrollSnapBack = {
		live: scrollBarLayout?.liveSnapBack === true,
		across: scrollBarLayout?.snapBackScale?.across ?? 1,
		along: scrollBarLayout?.snapBackScale?.along ?? 1,
	};
	const isInactive = inactive ?? windowActive === false;
	// Small bars, under a package that draws them: asked for here, or the
	// answer of the window or area this one is in.
	const insideSmall = useContext(ClassicySmallScrollBarsContext);
	const small = scrollBarLayout?.small === true && (smallBars || insideSmall);
	const verticalPolicy = scrollable ? vertical : "never";
	const horizontalPolicy = scrollable ? horizontal : "never";

	const viewportElRef = useRef<HTMLElement | null>(null);
	// The viewport element as state too, so the observers below move to a
	// new one (a `renderViewport` scroller that remounts).
	const [viewportEl, setViewportEl] = useState<HTMLElement | null>(null);
	const barRefs: Record<ClassicyScrollBarOrientation, BarRefs> = {
		vertical: {
			bar: useRef<HTMLDivElement | null>(null),
			track: useRef<HTMLDivElement | null>(null),
			thumb: useRef<HTMLDivElement | null>(null),
		},
		horizontal: {
			bar: useRef<HTMLDivElement | null>(null),
			track: useRef<HTMLDivElement | null>(null),
			thumb: useRef<HTMLDivElement | null>(null),
		},
	};
	const cornerRef = useRef<HTMLDivElement | null>(null);
	const barRefsRef = useRef(barRefs);
	barRefsRef.current = barRefs;

	const [shown, setShown] = useState<ClassicyScrollBarsShown>({
		vertical: verticalPolicy === "always",
		horizontal: horizontalPolicy === "always",
	});
	const shownRef = useRef(shown);
	shownRef.current = shown;
	const [thumbs, setThumbs] = useState<Thumbs>({
		vertical: NO_THUMB,
		horizontal: NO_THUMB,
	});
	const [fits, setFits] = useState({ vertical: true, horizontal: true });
	// Each axis at its start and its end (the arrows' `disabled`).
	const [ends, setEnds] = useState<Ends>({
		vertical: AT_BOTH_ENDS,
		horizontal: AT_BOTH_ENDS,
	});
	// The thumbs, fits and ends states as last set, for `update` to compare
	// with without waiting for the render.
	const thumbsRef = useRef(thumbs);
	const fitsRef = useRef(fits);
	const endsRef = useRef(ends);
	const policyRef = useRef({
		vertical: verticalPolicy,
		horizontal: horizontalPolicy,
		paired: pairBars,
	});
	policyRef.current = {
		vertical: verticalPolicy,
		horizontal: horizontalPolicy,
		paired: pairBars,
	};

	const onOverflowChangeRef = useRef(onOverflowChange);
	onOverflowChangeRef.current = onOverflowChange;
	const overflowRef = useRef<ClassicyScrollBarsShown | null>(null);

	// The view state put back (`initialScroll`), read at mount: tried on
	// each measurement until the viewport reaches it, the user takes over,
	// or SCROLL_RESTORE_MS pass. `restoreStartedRef` is when it was first
	// tried.
	const pendingRestoreRef = useRef<[number, number] | null | undefined>(
		undefined,
	);
	if (pendingRestoreRef.current === undefined) {
		pendingRestoreRef.current = classicyRestorableScroll(initialScroll);
	}
	const restoreStartedRef = useRef<number | null>(null);
	// The offsets last reported (`onScrollSettled`), or put back, and the
	// viewport's offsets at its last scroll event (read after it unmounts).
	const settledRef = useRef<[number, number]>(
		pendingRestoreRef.current ?? [0, 0],
	);
	const scrolledRef = useRef<[number, number] | null>(null);
	const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const onScrollSettledRef = useRef(onScrollSettled);
	onScrollSettledRef.current = onScrollSettled;

	// The head: drawn when given, or while a descendant asks for one
	// (useClassicyScrollAreaHead), which portals into it.
	const [headRequests, setHeadRequests] = useState(0);
	const [headEl, setHeadEl] = useState<HTMLDivElement | null>(null);
	const headElRef = useRef<HTMLDivElement | null>(null);
	const headRefCallback = useCallback((el: HTMLDivElement | null) => {
		headElRef.current = el;
		setHeadEl(el);
		// Where the viewport already is, sideways.
		const viewport = viewportElRef.current;
		if (el && viewport) el.scrollLeft = viewport.scrollLeft;
	}, []);
	const requestHead = useCallback(() => {
		setHeadRequests((n) => n + 1);
		return () => setHeadRequests((n) => n - 1);
	}, []);
	const headSlot = useMemo<ClassicyScrollAreaHeadSlot>(
		() => ({ element: headEl, request: requestHead }),
		[headEl, requestHead],
	);
	const showHead = head !== undefined || headRequests > 0;
	const onHeadChangeRef = useRef(onHeadChange);
	onHeadChangeRef.current = onHeadChange;
	// The last answer given, so an unmount with a head reports it gone (a
	// window keeps its header's mark from it) and one without says nothing.
	const reportedHeadRef = useRef(false);
	useEffect(() => {
		reportedHeadRef.current = showHead;
		onHeadChangeRef.current?.(showHead);
	}, [showHead]);
	useEffect(
		() => () => {
			if (!reportedHeadRef.current) return;
			reportedHeadRef.current = false;
			onHeadChangeRef.current?.(false);
		},
		[],
	);

	// Measure the viewport: which bars it needs, and where each thumb sits.
	// Runs on every layout change and scroll; sets state only on a change.
	const update = useCallback(() => {
		const el = viewportElRef.current;
		if (!el) return;
		// The view state put back, until the content lets the viewport
		// reach it (a pixel off counts, as sub-pixel rounding does).
		const restore = pendingRestoreRef.current;
		if (restore) {
			const now = Date.now();
			restoreStartedRef.current ??= now;
			if (now - restoreStartedRef.current > SCROLL_RESTORE_MS) {
				pendingRestoreRef.current = null;
			} else {
				if (el.scrollLeft !== restore[0]) el.scrollLeft = restore[0];
				if (el.scrollTop !== restore[1]) el.scrollTop = restore[1];
				if (
					Math.abs(el.scrollLeft - restore[0]) <= 1 &&
					Math.abs(el.scrollTop - restore[1]) <= 1
				) {
					pendingRestoreRef.current = null;
				}
			}
		}
		// The head scrolls sideways with the viewport.
		const headNow = headElRef.current;
		if (headNow && headNow.scrollLeft !== el.scrollLeft) {
			headNow.scrollLeft = el.scrollLeft;
		}
		const refs = barRefsRef.current;
		const current = shownRef.current;
		const vBar = refs.vertical.bar.current;
		const hBar = refs.horizontal.bar.current;
		// A bar not drawn is taken to be as thick as the one that is.
		const vSize = vBar?.offsetWidth ?? hBar?.offsetHeight ?? 0;
		const hSize = hBar?.offsetHeight ?? vBar?.offsetWidth ?? 0;
		const next = computeClassicyScrollBars({
			...policyRef.current,
			shown: current,
			size: { vertical: vSize, horizontal: hSize },
			scrollWidth: el.scrollWidth,
			scrollHeight: el.scrollHeight,
			clientWidth: el.clientWidth,
			clientHeight: el.clientHeight,
		});
		if (
			next.vertical !== current.vertical ||
			next.horizontal !== current.horizontal
		) {
			// Drawn on the next render; the layout effect measures again.
			shownRef.current = next;
			setShown(next);
			return;
		}
		const nextThumbs: Thumbs = { vertical: NO_THUMB, horizontal: NO_THUMB };
		const nextFits = { vertical: true, horizontal: true };
		const nextEnds: Ends = { vertical: AT_BOTH_ENDS, horizontal: AT_BOTH_ENDS };
		for (const orientation of ["vertical", "horizontal"] as const) {
			const axis = axisOf(el, orientation);
			nextFits[orientation] = classicyScrollAxisFits(axis);
			nextEnds[orientation] = classicyScrollAxisEnds(axis);
			if (!current[orientation]) continue;
			const track = trackOf(refs[orientation], orientation);
			const thumb = thumbOf(axis, track.length, refs[orientation], orientation);
			nextThumbs[orientation] =
				thumb.length > 0
					? { length: thumb.length, offset: track.start + thumb.offset }
					: NO_THUMB;
		}
		const thumbsNow = thumbsRef.current;
		if (
			!sameThumb(thumbsNow.vertical, nextThumbs.vertical) ||
			!sameThumb(thumbsNow.horizontal, nextThumbs.horizontal)
		) {
			thumbsRef.current = nextThumbs;
			setThumbs(nextThumbs);
		}
		const fitsNow = fitsRef.current;
		if (
			fitsNow.vertical !== nextFits.vertical ||
			fitsNow.horizontal !== nextFits.horizontal
		) {
			fitsRef.current = nextFits;
			setFits(nextFits);
		}
		const endsNow = endsRef.current;
		if (
			endsNow.vertical.start !== nextEnds.vertical.start ||
			endsNow.vertical.end !== nextEnds.vertical.end ||
			endsNow.horizontal.start !== nextEnds.horizontal.start ||
			endsNow.horizontal.end !== nextEnds.horizontal.end
		) {
			endsRef.current = nextEnds;
			setEnds(nextEnds);
		}
		const overflow = {
			vertical: el.scrollHeight > el.clientHeight + 1,
			horizontal: el.scrollWidth > el.clientWidth + 1,
		};
		const overflowNow = overflowRef.current;
		if (
			!overflowNow ||
			overflowNow.vertical !== overflow.vertical ||
			overflowNow.horizontal !== overflow.horizontal
		) {
			overflowRef.current = overflow;
			onOverflowChangeRef.current?.(overflow);
		}
		snapClassicyScrollPart(refs.vertical.bar.current);
		snapClassicyScrollPart(refs.horizontal.bar.current);
		snapClassicyScrollPart(cornerRef.current);
	}, []);

	// Every render may have moved something (bars drawn or removed, a policy
	// changed): measure before paint. Not the render that only commits the
	// thumbs, fits or ends states `update` itself set (one measurement per
	// scroll frame): that moves nothing it reads. It is told by what the
	// render committed, never by a flag a bailed-out render could leave set:
	// the thumbs, fits or ends object changed since the last commit, to the
	// one `update` set last, and the bars and their policies did not.
	const layoutInputs = [
		verticalPolicy,
		horizontalPolicy,
		pairBars,
		shown.vertical,
		shown.horizontal,
	].join();
	const committedRef = useRef<{
		inputs: string;
		thumbs: Thumbs;
		fits: typeof fits;
		ends: Ends;
	} | null>(null);
	useLayoutEffect(() => {
		const last = committedRef.current;
		committedRef.current = { inputs: layoutInputs, thumbs, fits, ends };
		const ownStateOnly =
			last !== null &&
			last.inputs === layoutInputs &&
			(last.thumbs !== thumbs || last.fits !== fits || last.ends !== ends) &&
			thumbs === thumbsRef.current &&
			fits === fitsRef.current &&
			ends === endsRef.current;
		if (ownStateOnly) return;
		update();
	});

	// Layout changes that are not renders of this component: the viewport or
	// its content resizing, the content changing, an image loading.
	useLayoutEffect(() => {
		const el = viewportEl;
		if (!el) return;
		const resizeObserver =
			typeof ResizeObserver === "undefined"
				? undefined
				: new ResizeObserver(() => update());
		const observeChildren = () => {
			if (!resizeObserver) return;
			resizeObserver.disconnect();
			resizeObserver.observe(el);
			for (const child of Array.from(el.children)) {
				resizeObserver.observe(child);
			}
		};
		observeChildren();
		// Content changes are measured once a frame, however many arrive
		// (typing, a list re-rendering its rows): the next animation frame,
		// before it paints.
		let frame = 0;
		const onMutation = (records: MutationRecord[]) => {
			// A style write on an element marked paint-only repaints it alone
			// (a progress bar's stripes, every frame): no content moves.
			if (records.every(isClassicyPaintOnlyStyleChange)) return;
			if (typeof requestAnimationFrame !== "function") {
				observeChildren();
				update();
				return;
			}
			if (frame) return;
			frame = requestAnimationFrame(() => {
				frame = 0;
				observeChildren();
				update();
			});
		};
		const mutationObserver =
			typeof MutationObserver === "undefined"
				? undefined
				: new MutationObserver(onMutation);
		// Elements added or removed anywhere (the resize observer then
		// watches the new children), text changes (inside a child whose box
		// does not grow, they move the content without a resize), and the
		// attributes that can move the content without resizing a child the
		// resize observer watches (an absolutely placed icon's `style`, a
		// `class` or `hidden` toggled), not the ones a list changes on every
		// focus or selection (`aria-*`, `tabindex`, `data-*`).
		mutationObserver?.observe(el, {
			childList: true,
			subtree: true,
			attributeFilter: ["class", "style", "hidden"],
			characterData: true,
		});
		el.addEventListener("load", update, true);
		// A text area's own text changes no element.
		el.addEventListener("input", update);
		return () => {
			if (frame && typeof cancelAnimationFrame === "function") {
				cancelAnimationFrame(frame);
			}
			resizeObserver?.disconnect();
			mutationObserver?.disconnect();
			el.removeEventListener("load", update, true);
			el.removeEventListener("input", update);
		};
	}, [viewportEl, update]);

	const viewportRefCallback = useCallback(
		(el: HTMLElement | null) => {
			viewportElRef.current = el;
			setRef(viewportRef, el);
			// Cleared when the scroller goes, so the observers leave it.
			setViewportEl(el);
		},
		[viewportRef],
	);

	// The root, for the presses and keys that end a pending restore.
	const rootElRef = useRef<HTMLDivElement | null>(null);
	const rootRefCallback = useCallback(
		(el: HTMLDivElement | null) => {
			rootElRef.current = el;
			setRef(ref, el);
		},
		[ref],
	);
	// The user scrolling or pressing anywhere in the area (a bar, the
	// content, a key) takes over from a restore still pending, so a later
	// measurement never moves the viewport back. Listened for only while an
	// `initialScroll` is pending, from the mount.
	useEffect(() => {
		const root = rootElRef.current;
		if (!root || !pendingRestoreRef.current) return;
		const events = [
			"wheel",
			"pointerdown",
			"mousedown",
			"touchstart",
			"keydown",
		];
		const takeOver = () => {
			pendingRestoreRef.current = null;
			for (const type of events) {
				root.removeEventListener(type, takeOver, { capture: true });
			}
		};
		for (const type of events) {
			root.addEventListener(type, takeOver, { capture: true, passive: true });
		}
		return () => {
			for (const type of events) {
				root.removeEventListener(type, takeOver, { capture: true });
			}
		};
	}, []);

	// The offsets once scrolling has ended (`onScrollSettled`), when they
	// changed; never while a restore is still pending.
	const settle = useCallback(() => {
		settleTimerRef.current = null;
		const at = scrolledRef.current;
		if (!at || pendingRestoreRef.current) return;
		const last = settledRef.current;
		if (at[0] === last[0] && at[1] === last[1]) return;
		settledRef.current = at;
		onScrollSettledRef.current?.(at);
	}, []);
	const onViewportScrolled = useCallback(
		(el: HTMLElement) => {
			scrolledRef.current = [el.scrollLeft, el.scrollTop];
			if (!onScrollSettledRef.current) return;
			if (settleTimerRef.current !== null) {
				clearTimeout(settleTimerRef.current);
			}
			settleTimerRef.current = setTimeout(settle, SCROLL_SETTLE_MS);
		},
		[settle],
	);
	// A report still due when the area goes is made then.
	useEffect(
		() => () => {
			if (settleTimerRef.current === null) return;
			clearTimeout(settleTimerRef.current);
			settle();
		},
		[settle],
	);

	const scrollBy = useCallback(
		(orientation: ClassicyScrollBarOrientation, delta: number) => {
			const el = viewportElRef.current;
			if (!el) return;
			if (orientation === "vertical") el.scrollTop += delta;
			else el.scrollLeft += delta;
			update();
		},
		[update],
	);

	// The viewport, for a file drag nearing its edge to scroll it
	// (`startClassicyFileDrag`): by the area's line step, its bars redrawn.
	const lineStepRef = useRef(lineStep);
	lineStepRef.current = lineStep;
	useEffect(() => {
		if (!viewportEl || !scrollable) return;
		return registerClassicyScrollViewport(viewportEl, {
			lineStep: () => lineStepRef.current,
			scrollBy: (dx, dy) => {
				if (dx) scrollBy("horizontal", dx);
				if (dy) scrollBy("vertical", dy);
			},
		});
	}, [viewportEl, scrollable, scrollBy]);

	// A focused root (a list box that takes the keyboard itself) scrolls its
	// viewport for the keys a focused scroller takes, unless its own handler
	// used the key: the browser would scroll an ancestor instead.
	const onRootKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
		rootProps.onKeyDown?.(e);
		const el = viewportElRef.current;
		if (!el || !scrollable || e.defaultPrevented) return;
		if (e.target !== e.currentTarget || e.altKey || e.ctrlKey || e.metaKey) {
			return;
		}
		const page = Math.max(el.clientHeight - lineStep, lineStep);
		const steps: Record<string, [ClassicyScrollBarOrientation, number]> = {
			ArrowUp: ["vertical", -lineStep],
			ArrowDown: ["vertical", lineStep],
			ArrowLeft: ["horizontal", -lineStep],
			ArrowRight: ["horizontal", lineStep],
			PageUp: ["vertical", -page],
			PageDown: ["vertical", page],
			" ": ["vertical", e.shiftKey ? -page : page],
			Home: ["vertical", -el.scrollHeight],
			End: ["vertical", el.scrollHeight],
		};
		const step = steps[e.key];
		if (!step) return;
		e.preventDefault();
		scrollBy(step[0], step[1]);
	};

	const bar = (orientation: ClassicyScrollBarOrientation) => (
		<ClassicyScrollBar
			orientation={orientation}
			refs={barRefs[orientation]}
			viewportRef={viewportElRef}
			thumb={thumbs[orientation]}
			fits={fits[orientation]}
			ends={ends[orientation]}
			inactive={isInactive}
			lineStep={lineStep}
			thumbDrag={thumbDrag}
			snapBack={snapBack}
			accessories={barAccessories?.[orientation]}
			scrollBy={scrollBy}
			update={update}
		/>
	);

	return (
		<ClassicyScrollAreaHeadContext.Provider value={headSlot}>
			<ClassicySmallScrollBarsContext.Provider value={small}>
				{/* biome-ignore lint/a11y/noStaticElementInteractions: the keys only reach a root its caller made focusable (with its role); the area adds none */}
				<div
					{...rootProps}
					ref={rootRefCallback}
					onKeyDown={onRootKeyDown}
					className={classNames(
						"classicyScrollArea",
						small ? "classicyScrollAreaSmall" : "",
						classicyStateClasses({ inactive: isInactive }),
						className,
					)}
					style={style}
				>
					{showHead && (
						<div ref={headRefCallback} className="classicyScrollAreaHead">
							{head}
						</div>
					)}
					<div className="classicyScrollAreaBody">
						{renderViewport ? (
							renderViewport({
								ref: viewportRefCallback,
								className: classNames(
									"classicyScrollAreaViewport",
									scrollable ? "" : "classicyScrollAreaViewportClipped",
								),
								onScroll: (e) => {
									update();
									onViewportScrolled(e.currentTarget);
									onScroll?.(e as UIEvent<HTMLDivElement>);
								},
							})
						) : (
							<div
								{...viewportProps}
								ref={viewportRefCallback}
								className={classNames(
									"classicyScrollAreaViewport",
									scrollable ? "" : "classicyScrollAreaViewportClipped",
									viewportClassName,
									viewportProps?.className,
								)}
								onScroll={(e) => {
									update();
									onViewportScrolled(e.currentTarget);
									onScroll?.(e);
									viewportProps?.onScroll?.(e);
								}}
							>
								{children}
							</div>
						)}
						{shown.vertical && bar("vertical")}
					</div>
					{shown.horizontal && (
						<div className="classicyScrollAreaFoot">
							{bar("horizontal")}
							{shown.vertical && (
								<div
									ref={cornerRef}
									className={classNames(
										"classicyScrollAreaCorner",
										classicyStateClasses({ inactive: isInactive }),
									)}
									data-classicy-part="scroll-corner"
									aria-hidden="true"
								/>
							)}
						</div>
					)}
				</div>
			</ClassicySmallScrollBarsContext.Provider>
		</ClassicyScrollAreaHeadContext.Provider>
	);
});

type ClassicyScrollBarProps = {
	orientation: ClassicyScrollBarOrientation;
	refs: BarRefs;
	viewportRef: RefObject<HTMLElement | null>;
	thumb: ClassicyScrollThumb;
	fits: boolean;
	/** The axis at its start and its end: the arrows' `disabled`. */
	ends: ClassicyScrollAxisEnds;
	inactive: boolean;
	lineStep: number;
	thumbDrag: ClassicyScrollThumbDrag;
	snapBack: ClassicyScrollSnapBack;
	accessories?: ClassicyScrollBarAccessories;
	scrollBy: (orientation: ClassicyScrollBarOrientation, delta: number) => void;
	update: () => void;
};

type PressedPart = "start" | "end" | "track" | null;

// One bar: the arrows (with their twins, under the arrow layout "double")
// and track in a row (their order is the package's), and the thumb over the
// track.
const ClassicyScrollBar = ({
	orientation,
	refs,
	viewportRef,
	thumb,
	fits,
	ends,
	inactive,
	lineStep,
	thumbDrag,
	snapBack,
	accessories,
	scrollBy,
	update,
}: ClassicyScrollBarProps) => {
	const vertical = orientation === "vertical";
	const repeat = useClassicyPressRepeat();
	const layout = useClassicyAppearanceLayout();
	// The two stored fields one by one, so that a bar is drawn again only when
	// one of them changes, and each optional: a bar may be drawn over a store
	// that holds no appearance.
	const scrollArrows = useAppManager(
		(s) => s.System?.Manager?.Appearance?.scrollArrows,
	);
	const smartScrolling = useAppManager(
		(s) => s.System?.Manager?.Appearance?.smartScrolling,
	);
	const stored = { scrollArrows, smartScrolling };
	const arrows = resolveClassicyScrollArrows(stored, layout);
	const double = arrows === "double";
	// The arrows' places set where the track starts and, with the twins, how
	// long it is, and a change of the choice draws the bars again and not the
	// scroll area that measures them: measure then. The desktop's split class
	// follows the choice under a package that lists no layouts too. The scroll
	// area itself measures at the mount.
	const arrowPlaces = `${arrows} ${classicyScrollArrowsChoice(stored) === "single"}`;
	const measuredArrowPlacesRef = useRef(arrowPlaces);
	useLayoutEffect(() => {
		if (measuredArrowPlacesRef.current === arrowPlaces) return;
		measuredArrowPlacesRef.current = arrowPlaces;
		update();
	}, [arrowPlaces, update]);
	// The track's pattern aligned to the window (the package's
	// `scrollBar.patternOrigin: "window"`, System 7): the window's content
	// origin published on the bar and its track.
	useClassicyScrollPatternOrigin(
		refs.bar,
		refs.track,
		layout.scrollBar?.patternOrigin === "window",
	);
	const [pressed, setPressed] = useState<PressedPart>(null);
	const [dragging, setDragging] = useState(false);
	// An on-release drag's outline: where it is drawn (from the bar's start)
	// and how long it is (the thumb's length).
	const [outline, setOutline] = useState<ClassicyScrollThumb | null>(null);
	// The thumb as last drawn, for an outline snapping back over it.
	const thumbRef = useRef(thumb);
	thumbRef.current = thumb;
	const stopDragRef = useRef<(() => void) | null>(null);
	// The arrow or track held now, and how to end that hold.
	const heldRef = useRef<PressedPart>(null);
	const endHoldRef = useRef<(() => void) | null>(null);
	useEffect(
		() => () => {
			stopDragRef.current?.();
			endHoldRef.current?.();
		},
		[],
	);

	const along = (e: { clientX: number; clientY: number }) =>
		vertical ? e.clientY : e.clientX;

	// A press anywhere on the bar keeps focus where it is (a native scroll
	// bar takes none) and starts no text selection.
	const keepFocus = (e: ReactMouseEvent) => e.preventDefault();

	/**
	 * Holds an arrow or the track until the button comes up anywhere or the
	 * pointer stream is lost. While held, `begin()` (the part's repeat) runs
	 * whenever the pointer is over the part: leaving it stops the repeat and
	 * the pressed look, coming back over it starts them again, as Mac OS and
	 * a browser's own scroll bar do.
	 */
	const hold = (
		part: Exclude<PressedPart, null>,
		el: HTMLElement,
		begin: (
			run: (step: () => boolean | undefined) => void,
			pointer?: MouseEvent,
		) => void,
		cleanup?: () => void,
	) => {
		endHoldRef.current?.();
		heldRef.current = part;
		const run = (step: () => boolean | undefined) => {
			setPressed(part);
			repeat.start(step, () => setPressed(null));
		};
		const onLeave = () => repeat.stop();
		// Coming back over the part: where it came back is the pointer now.
		const onEnter = (e: MouseEvent) => {
			if (heldRef.current === part) begin(run, e);
		};
		const end = () => {
			if (endHoldRef.current !== end) return;
			endHoldRef.current = null;
			heldRef.current = null;
			el.removeEventListener("mouseleave", onLeave);
			el.removeEventListener("mouseenter", onEnter);
			document.removeEventListener("mouseup", end, true);
			stopWatchingPointerStream();
			cleanup?.();
			repeat.stop();
		};
		el.addEventListener("mouseleave", onLeave);
		el.addEventListener("mouseenter", onEnter);
		document.addEventListener("mouseup", end, true);
		const stopWatchingPointerStream = onClassicyPointerStreamLost(end);
		endHoldRef.current = end;
		begin(run);
	};

	const pressArrow = (
		e: ReactMouseEvent<HTMLDivElement>,
		direction: 1 | -1,
	) => {
		if (e.button !== 0) return;
		keepFocus(e);
		hold(direction < 0 ? "start" : "end", e.currentTarget, (run) =>
			run(() => {
				scrollBy(orientation, direction * lineStep);
				return undefined;
			}),
		);
	};

	const pressTrack = (e: ReactMouseEvent<HTMLDivElement>) => {
		if (e.button !== 0) return;
		keepFocus(e);
		const barEl = refs.bar.current;
		const el = viewportRef.current;
		if (!barEl || !el || fits) return;
		const barStart = (r: DOMRect) => (vertical ? r.top : r.left);
		// The pointer, in the bar's coordinates (the thumb's offset is too);
		// it may move while the track is held.
		let pointer = along(e) - barStart(barEl.getBoundingClientRect());
		const onMove = (ev: MouseEvent) => {
			pointer = along(ev) - barStart(barEl.getBoundingClientRect());
		};
		document.addEventListener("mousemove", onMove, true);
		const page = () =>
			Math.max(
				(vertical ? el.clientHeight : el.clientWidth) - lineStep,
				lineStep,
			);
		// Where the thumb is now, from the content rather than the last
		// render, so the repeat sees each page it has just scrolled.
		const thumbNow = () => {
			const track = trackOf(refs, orientation);
			const t = thumbOf(
				axisOf(el, orientation),
				track.length,
				refs,
				orientation,
			);
			return {
				start: track.start + t.offset,
				end: track.start + t.offset + t.length,
			};
		};
		// The part of the track being paged, from the track's start along
		// the bar: the stretch between the thumb and the arrow on the
		// pointer's side, published on the track as
		// `--classicy-scroll-page-start` and `--classicy-scroll-page-length`
		// while the track is held and paging, so a package can draw that
		// side alone (Windows inverted it; HIG7's Mac OS darkened nothing),
		// and removed when the paging stops or the hold ends.
		const trackEl = e.currentTarget;
		const publishPaged = (direction: -1 | 1 | null) => {
			if (direction === null) {
				trackEl.style.removeProperty("--classicy-scroll-page-start");
				trackEl.style.removeProperty("--classicy-scroll-page-length");
				return;
			}
			const track = trackOf(refs, orientation);
			const t = thumbNow();
			const start = direction < 0 ? 0 : t.end - track.start;
			const length =
				direction < 0 ? t.start - track.start : track.length - start;
			trackEl.style.setProperty(
				"--classicy-scroll-page-start",
				`${Math.max(0, Math.round(start))}px`,
			);
			trackEl.style.setProperty(
				"--classicy-scroll-page-length",
				`${Math.max(0, Math.round(length))}px`,
			);
		};
		hold(
			"track",
			trackEl,
			(run, entered) => {
				// Toward the pointer where it is now (a return over the track
				// may be on the thumb's other side): where it came back over
				// the track, else where it last moved.
				if (entered) {
					pointer = along(entered) - barStart(barEl.getBoundingClientRect());
				}
				const direction = pointer < thumbNow().start ? -1 : 1;
				publishPaged(direction);
				run(() => {
					// Stop once the thumb reaches the pointer (HIG7 p.165).
					const t = thumbNow();
					if (direction < 0 ? pointer >= t.start : pointer < t.end) {
						publishPaged(null);
						return false;
					}
					scrollBy(orientation, direction * page());
					publishPaged(direction);
					return undefined;
				});
			},
			() => {
				document.removeEventListener("mousemove", onMove, true);
				publishPaged(null);
			},
		);
	};

	const pressThumb = (e: ReactMouseEvent<HTMLDivElement>) => {
		if (e.button !== 0) return;
		keepFocus(e);
		const el = viewportRef.current;
		if (!el) return;
		stopDragRef.current?.();
		const from = along(e);
		const startPosition = vertical ? el.scrollTop : el.scrollLeft;
		// The track, the thumb's length and its travel now, and the thumb
		// offset (from the track's start, unrounded) the pointer asks for.
		const measure = (ev: { clientX: number; clientY: number }) => {
			const axis = axisOf(el, orientation);
			const track = trackOf(refs, orientation);
			const thumbLength = thumbOf(axis, track.length, refs, orientation).length;
			const travel = track.length - thumbLength;
			const range = axis.total - axis.visible;
			if (travel <= 0 || range <= 0) return null;
			const startOffset = (startPosition * travel) / range;
			return {
				axis,
				track,
				thumbLength,
				offset: Math.min(Math.max(startOffset + along(ev) - from, 0), travel),
				moved: along(ev) !== from,
			};
		};
		const scrollTo = (m: NonNullable<ReturnType<typeof measure>>) => {
			const position = classicyScrollPositionForThumb(
				m.axis,
				m.track.length,
				m.thumbLength,
				m.offset,
			);
			if (vertical) el.scrollTop = position;
			else el.scrollLeft = position;
			update();
		};

		const onRelease = thumbDrag === "onRelease";
		// An on-release drag always snaps back; a live one when the package
		// says so (Windows), else it follows the pointer anywhere (Mac OS 8).
		const snapsBack = onRelease || snapBack.live;
		const barEl = refs.bar.current;
		// Read once per drag (a style read): how far the pointer may stray,
		// the theme's knob on every side, else the bar's thickness across
		// ("the width of the scroll box") times the package's scale, across
		// the bar and along it.
		const thickness = barEl
			? vertical
				? barEl.offsetWidth
				: barEl.offsetHeight
			: 0;
		const knob =
			snapsBack && barEl
				? readClassicyThemeVar(SNAP_BACK_VAR, Number.NaN, barEl)
				: Number.NaN;
		const reach = Number.isFinite(knob)
			? { across: knob, along: knob }
			: {
					across: thickness * snapBack.across,
					along: thickness * snapBack.along,
				};
		const reachX = vertical ? reach.across : reach.along;
		const reachY = vertical ? reach.along : reach.across;
		// Within that reach of the bar's own pixels: its box grown by it,
		// its right and bottom edges counted out, as QuickDraw's PtInRect and
		// Windows' did (the pointer at a pixel's column is `clientX`, and the
		// bar's last column is its right edge less one).
		const nearBar = (ev: MouseEvent) => {
			if (!barEl || !snapsBack) return true;
			const r = barEl.getBoundingClientRect();
			return (
				ev.clientX >= r.left - reachX &&
				ev.clientX < r.right + reachX &&
				ev.clientY >= r.top - reachY &&
				ev.clientY < r.bottom + reachY
			);
		};
		// A live drag snapped back: the content where the drag found it.
		const scrollToStart = () => {
			if ((vertical ? el.scrollTop : el.scrollLeft) === startPosition) return;
			if (vertical) el.scrollTop = startPosition;
			else el.scrollLeft = startPosition;
			update();
		};
		// Where an on-release drag would scroll to if released now; null
		// while the outline is snapped back (or nothing has moved).
		let target: ReturnType<typeof measure> = null;

		const onMove = (ev: MouseEvent) => {
			if (!onRelease) {
				// Too far from the bar (a package that snaps a live drag
				// back): the content goes back to where the drag started
				// until the pointer returns, as Windows' scroll box does.
				if (!nearBar(ev)) {
					scrollToStart();
					return;
				}
				const m = measure(ev);
				if (m) scrollTo(m);
				return;
			}
			const m = nearBar(ev) ? measure(ev) : null;
			target = m?.moved ? m : null;
			const at = thumbRef.current;
			setOutline(
				m
					? {
							length: m.thumbLength,
							offset: m.track.start + Math.round(m.offset),
						}
					: { length: at.length, offset: at.offset },
			);
		};
		// While an on-release drag holds the outline, the content stays where
		// the outline measures it from: the keys and the wheel that would
		// scroll it are swallowed (Mac OS tracked the mouse alone), and Escape
		// cancels the drag, scrolling nothing, as a file drag's does.
		const onKey = (ev: KeyboardEvent) => {
			ev.preventDefault();
			ev.stopPropagation();
			if (ev.key === "Escape") cancel();
		};
		const onWheel = (ev: WheelEvent) => ev.preventDefault();
		const end = (commit: boolean) => {
			document.removeEventListener("mousemove", onMove, true);
			document.removeEventListener("mouseup", release, true);
			window.removeEventListener("keydown", onKey, true);
			window.removeEventListener("wheel", onWheel, true);
			stopWatchingPointerStream();
			if (stopDragRef.current === cancel) stopDragRef.current = null;
			setDragging(false);
			setOutline(null);
			if (commit && target) scrollTo(target);
		};
		// A release scrolls an on-release drag to where it was let go (where
		// the outline is, unless snapped back).
		const release = (ev: MouseEvent) => {
			if (onRelease) onMove(ev);
			end(true);
		};
		// A lost stream ends a live drag where it is, as a release there
		// would; an on-release drag is canceled, scrolling nothing.
		const cancel = () => end(false);
		document.addEventListener("mousemove", onMove, true);
		document.addEventListener("mouseup", release, true);
		if (onRelease) {
			window.addEventListener("keydown", onKey, true);
			window.addEventListener("wheel", onWheel, {
				capture: true,
				passive: false,
			});
		}
		const stopWatchingPointerStream = onClassicyPointerStreamLost(cancel);
		stopDragRef.current = cancel;
		setDragging(true);
		if (onRelease) setOutline({ length: thumb.length, offset: thumb.offset });
	};

	return (
		<div
			ref={refs.bar}
			className={classNames(
				"classicyScrollBar",
				vertical ? "classicyScrollBarVertical" : "classicyScrollBarHorizontal",
				classicyStateClasses({ inactive, fits }),
			)}
			data-classicy-part="scrollbar"
			aria-hidden="true"
			onMouseDown={keepFocus}
		>
			{isDrawn(accessories?.start) && (
				<div
					className="classicyScrollBarAccessory classicyScrollBarAccessoryStart"
					data-classicy-part="scroll-accessory-start"
				>
					{accessories.start}
				</div>
			)}
			{isDrawn(accessories?.end) && (
				<div
					className="classicyScrollBarAccessory classicyScrollBarAccessoryEnd"
					data-classicy-part="scroll-accessory-end"
				>
					{accessories.end}
				</div>
			)}
			{/* biome-ignore lint/a11y/noStaticElementInteractions: a scroll bar is a pointer affordance; the viewport is the keyboard- and AT-scrollable region */}
			<div
				className={classNames(
					"classicyScrollBarArrow",
					"classicyScrollBarArrowStart",
					classicyStateClasses({
						pressed: pressed === "start",
						disabled: ends.start,
					}),
				)}
				data-classicy-part="scroll-arrow-start"
				onMouseDown={(e) => pressArrow(e, -1)}
			/>
			{double && (
				// biome-ignore lint/a11y/noStaticElementInteractions: a scroll bar is a pointer affordance; the viewport is the keyboard- and AT-scrollable region
				<div
					className={classNames(
						"classicyScrollBarArrow",
						"classicyScrollBarArrowEndTwin",
						classicyStateClasses({
							pressed: pressed === "end",
							disabled: ends.end,
						}),
					)}
					data-classicy-part="scroll-arrow-end-twin"
					onMouseDown={(e) => pressArrow(e, 1)}
				/>
			)}
			{/* biome-ignore lint/a11y/noStaticElementInteractions: a scroll bar is a pointer affordance; the viewport is the keyboard- and AT-scrollable region */}
			<div
				ref={refs.track}
				className={classNames(
					"classicyScrollBarTrack",
					classicyStateClasses({ pressed: pressed === "track" }),
				)}
				data-classicy-part="scroll-track"
				onMouseDown={pressTrack}
			/>
			{double && (
				// biome-ignore lint/a11y/noStaticElementInteractions: a scroll bar is a pointer affordance; the viewport is the keyboard- and AT-scrollable region
				<div
					className={classNames(
						"classicyScrollBarArrow",
						"classicyScrollBarArrowStartTwin",
						classicyStateClasses({
							pressed: pressed === "start",
							disabled: ends.start,
						}),
					)}
					data-classicy-part="scroll-arrow-start-twin"
					onMouseDown={(e) => pressArrow(e, -1)}
				/>
			)}
			{/* biome-ignore lint/a11y/noStaticElementInteractions: a scroll bar is a pointer affordance; the viewport is the keyboard- and AT-scrollable region */}
			<div
				className={classNames(
					"classicyScrollBarArrow",
					"classicyScrollBarArrowEnd",
					classicyStateClasses({
						pressed: pressed === "end",
						disabled: ends.end,
					}),
				)}
				data-classicy-part="scroll-arrow-end"
				onMouseDown={(e) => pressArrow(e, 1)}
			/>
			{/* biome-ignore lint/a11y/noStaticElementInteractions: a scroll bar is a pointer affordance; the viewport is the keyboard- and AT-scrollable region */}
			<div
				ref={refs.thumb}
				className={classNames(
					"classicyScrollBarThumb",
					classicyStateClasses({ dragging }),
				)}
				data-classicy-part="scroll-thumb"
				hidden={thumb.length === 0}
				style={
					{
						"--classicy-scroll-thumb-offset": `${thumb.offset}px`,
						"--classicy-scroll-thumb-length": `${thumb.length}px`,
					} as CSSProperties
				}
				onMouseDown={pressThumb}
			/>
			{outline && (
				<div
					className="classicyScrollBarDragOutline"
					data-classicy-part="scroll-drag-outline"
					aria-hidden="true"
					style={
						{
							"--classicy-scroll-outline-offset": `${outline.offset}px`,
							"--classicy-scroll-outline-length": `${outline.length}px`,
						} as CSSProperties
					}
				/>
			)}
		</div>
	);
};
