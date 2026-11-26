import classNames from "classnames";
import {
	type CSSProperties,
	type FC as FunctionalComponent,
	type KeyboardEvent,
	type MouseEvent,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { CLASSICY_PART_ATTRIBUTE } from "@/Appearance/vocabulary/ClassicyVocabulary";
import { ClassicyIconImage } from "@/SystemFolder/SystemResources/Icon/ClassicyIconImage.internal";

export type ClassicyWindowTitleBarProps = {
	/** The title text. Empty, the bar draws one title-less center band. */
	title: string;
	/**
	 * The proxy icon drawn before the title (document variant only), for a
	 * window that represents an item, as Mac OS 8.5 draws one (a folder,
	 * disk or document window); without it the title stands alone.
	 */
	icon?: string;
	/** Leaves the proxy icon out. */
	hideIcon?: boolean;
	/**
	 * The proxy icon stands for a volume (a disk), which Mac OS 8.5 does not
	 * draw while its window is inactive (the title keeps its place): adds
	 * `classicyWindowIconVolume` to the icon, for the package to hide.
	 */
	iconVolume?: boolean;
	/**
	 * `"document"` (the default) draws the side bands around the title;
	 * `"utility"` (a windoid) draws one center band and no title text,
	 * unless `utilityTitle` asks for it.
	 */
	variant?: "document" | "utility";
	/**
	 * A utility bar draws its `title` between two bands of its texture, with
	 * no proxy icon, as Mac OS 8.5's Application Switcher palette does
	 * (HIGOS8 p.103 lets a utility window carry a title). Defaults to `false`.
	 */
	utilityTitle?: boolean;
	/** A modal dialog's bar: adds `classicyWindowTitleBarModal`, never a zoom box. */
	modal?: boolean;
	/** Draws the close box and is called, with no arguments, by its click, Enter or Space. */
	onClose?: () => void;
	/**
	 * Draws the zoom box (not on a modal bar) and is called, with no
	 * arguments, by its click, Enter or Space.
	 */
	onZoom?: () => void;
	/**
	 * Draws the zoom box (not on a modal bar) like `onZoom`, and is called
	 * instead of it with the Option and Shift keys held at the press, for a
	 * window whose zoom box does more than zoom (the Application Switcher's
	 * palette: Option-click and Option-Shift-click, Mac OS 8.5).
	 */
	onZoomKeys?: (keys: ClassicyZoomBoxKeys) => void;
	/** Draws the collapse box and is called by its click. */
	onCollapse?: (e: MouseEvent<HTMLDivElement>) => void;
	/** Called by Enter or Space on the collapse box; without it they click the box. */
	onCollapseKey?: () => void;
	/** Mouse-down on the title area (the drag handle). */
	onTitleMouseDown?: (e: MouseEvent<HTMLDivElement>) => void;
	/** Double-click on the title area. */
	onTitleDoubleClick?: () => void;
	/** Extra class names, after the bar's own. */
	className?: string;
	/** Inline style for the bar's root element. */
	style?: CSSProperties;
};

/** The modifier keys held when the zoom box was pressed (`onZoomKeys`). */
export type ClassicyZoomBoxKeys = { option: boolean; shift: boolean };

const zoomBoxKeys = (e: {
	altKey: boolean;
	shiftKey: boolean;
}): ClassicyZoomBoxKeys => ({ option: e.altKey, shift: e.shiftKey });

/**
 * Whether a title is wider than its box: Mac OS 8.5 then draws it condensed
 * and truncated (TN1142, "Window titles are now drawn using condensed and
 * truncated text if the window's title is too large to be displayed in the
 * title bar"; `resources/screenshots/mac-os-8.5/platinum-85-finder-long-title.png`).
 * Measured uncondensed, again whenever the box or the title changes; the
 * title text box gets `classicyWindowTitleCondensed` for the package to
 * draw (Platinum: each advance a pixel tighter, then the ellipsis).
 */
const useTitleCondensed = (title: string) => {
	const ref = useRef<HTMLDivElement | null>(null);
	const [condensed, setCondensed] = useState(false);
	// biome-ignore lint/correctness/useExhaustiveDependencies: the title isn't read in the effect; a new title is a new width to measure, which the box's size need not change
	useLayoutEffect(() => {
		const box = ref.current;
		const text = box?.firstElementChild as HTMLElement | null;
		if (!box || !text) return;
		const measure = () => {
			const was = box.classList.contains("classicyWindowTitleCondensed");
			if (was) box.classList.remove("classicyWindowTitleCondensed");
			const overflows = text.scrollWidth > text.clientWidth + 0.5;
			if (was) box.classList.add("classicyWindowTitleCondensed");
			setCondensed(overflows);
			// The title on whole device pixels: centered between its bands, its
			// box can start half a pixel in, where a one-pixel strike would
			// blend; shifted by the fraction (`--classicy-title-snap`, read as
			// a relative offset), its letters stay 1-bit. Set on the title
			// area, so the proxy icon before the title (a whole number of
			// pixels from it) shifts with it: at half a pixel each browser
			// rounded the image a different way.
			const area = box.parentElement ?? box;
			const ratio = box.ownerDocument.defaultView?.devicePixelRatio || 1;
			const shift =
				Number.parseFloat(
					area.style.getPropertyValue("--classicy-title-snap"),
				) || 0;
			const left = box.getBoundingClientRect().left - shift;
			const snap = Math.round(left * ratio) / ratio - left;
			if (Math.abs(snap) < 0.0005)
				area.style.removeProperty("--classicy-title-snap");
			else area.style.setProperty("--classicy-title-snap", `${snap}px`);
		};
		measure();
		if (typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver(measure);
		observer.observe(box);
		// The title area moves the box when the bar resizes, its size unchanged.
		if (box.parentElement) observer.observe(box.parentElement);
		return () => observer.disconnect();
	}, [title]);
	return [ref, condensed] as const;
};

/** Enter or Space on a control box, the keys that press a button. */
const isPressKey = (e: KeyboardEvent<HTMLDivElement>) =>
	e.key === "Enter" || e.key === " ";

/**
 * A press on a control box leaves the keyboard where it is, as the title
 * area, the frame and the grow box do: on Mac OS 8.1 a click on Note Pad's
 * zoom box left the insertion point in its text, and the next key typed went
 * there (Infinite Mac; the window-core report). A box takes the DOM focus
 * from the keyboard only (Tab); a held box still draws pressed, since
 * `:active` applies with the press's default prevented (Chromium and
 * Firefox), and its click still comes.
 */
const keepKeyboardFocus = (e: MouseEvent<HTMLDivElement>) => {
	e.preventDefault();
};

/**
 * The Mac OS 8 title bar, shared by `ClassicyWindow` and
 * `ClassicyWindowFrame`: the control boxes (close, zoom, collapse; each
 * wrapper carries `data-classicy-control`), and the title area between them,
 * which holds the stripe bands, the proxy icon and the title text. A box is
 * drawn only when its handler is given, so an Appearance Package skins one
 * title bar for both chromes.
 *
 * Presentational: it reads no store and dispatches nothing; the window owns
 * the behavior and passes it in. The boxes are buttons named "Close", "Zoom"
 * and "Collapse".
 *
 * Its styles exist only under a `.classicyWindow` or `.classicyWindowFrame`
 * root (`ClassicyWindowTitleBar.scss` is included by those two sheets), so
 * rendered on its own it is unstyled: mount it inside one of those chromes.
 *
 * ```tsx
 * <ClassicyWindowTitleBar title="Untitled" onClose={close} onZoom={zoom} />
 * ```
 */
export const ClassicyWindowTitleBar: FunctionalComponent<
	ClassicyWindowTitleBarProps
> = ({
	title,
	icon,
	hideIcon,
	iconVolume = false,
	variant = "document",
	utilityTitle = false,
	modal = false,
	onClose,
	onZoom,
	onZoomKeys,
	onCollapse,
	onCollapseKey,
	onTitleMouseDown,
	onTitleDoubleClick,
	className,
	style,
}) => {
	const [titleRef, condensed] = useTitleCondensed(title);
	// The boxes either side of the title, so a package can center the title
	// on the bar, not between its boxes, as Mac OS 8.1 does (a close box on
	// the left, a zoom and a collapse box on the right): the band on the
	// side with fewer boxes takes the difference as a basis
	// (`--classicy-title-bar-lead`, `-trail`, in boxes).
	const zoomBox = Boolean(onZoom || onZoomKeys) && !modal;
	const balance = (zoomBox ? 1 : 0) + (onCollapse ? 1 : 0) - (onClose ? 1 : 0);
	const titleStyle = {
		"--classicy-title-bar-lead": Math.max(0, balance),
		"--classicy-title-bar-trail": Math.max(0, -balance),
	} as CSSProperties;
	return (
		<div
			className={classNames(
				"classicyWindowTitleBar",
				modal === true ? "classicyWindowTitleBarModal" : "",
				variant === "utility" && utilityTitle && title !== ""
					? "classicyWindowTitleBarUtilityTitle"
					: "",
				className,
			)}
			style={style}
		>
			{onClose && (
				<div
					className={"classicyWindowControlBox"}
					{...{ [CLASSICY_PART_ATTRIBUTE.control]: "close" }}
				>
					{/* biome-ignore lint/a11y/useSemanticElements: custom window control styled as pixel-precise box */}
					<div
						className={"classicyWindowCloseBox"}
						role="button"
						aria-label="Close"
						tabIndex={0}
						onMouseDown={keepKeyboardFocus}
						onClick={() => onClose()}
						onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
							if (isPressKey(e)) onClose();
						}}
					></div>
				</div>
			)}
			{/* biome-ignore lint/a11y/noStaticElementInteractions: title bar is a mouse-only drag handle */}
			<div
				className={"classicyWindowTitle"}
				style={titleStyle}
				role="presentation"
				onMouseDown={onTitleMouseDown}
				// The window binds its drag's mouseup once, on its root element;
				// mouseup here bubbles to it.
				onDoubleClick={onTitleDoubleClick}
			>
				{title !== "" && (variant !== "utility" || utilityTitle) ? (
					<>
						<div className={"classicyWindowTitleLeft"}></div>
						{!hideIcon && icon && variant !== "utility" && (
							<div
								className={classNames(
									"classicyWindowIcon",
									iconVolume ? "classicyWindowIconVolume" : "",
								)}
							>
								<ClassicyIconImage src={icon} alt={title} />
							</div>
						)}
						<div
							ref={titleRef}
							className={classNames(
								"classicyWindowTitleText",
								condensed ? "classicyWindowTitleCondensed" : "",
							)}
						>
							<p>{title}</p>
						</div>
						<div className={"classicyWindowTitleRight"}></div>
					</>
				) : (
					<div className={"classicyWindowTitleCenter"}></div>
				)}
			</div>
			{zoomBox && (
				<div
					className={"classicyWindowControlBox"}
					{...{ [CLASSICY_PART_ATTRIBUTE.control]: "zoom" }}
				>
					{/* biome-ignore lint/a11y/useSemanticElements: custom window control styled as pixel-precise box */}
					<div
						className={"classicyWindowZoomBox"}
						role="button"
						aria-label="Zoom"
						tabIndex={0}
						onMouseDown={keepKeyboardFocus}
						onClick={(e) =>
							onZoomKeys ? onZoomKeys(zoomBoxKeys(e)) : onZoom?.()
						}
						onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
							if (!isPressKey(e)) return;
							if (onZoomKeys) onZoomKeys(zoomBoxKeys(e));
							else onZoom?.();
						}}
					></div>
				</div>
			)}
			{onCollapse && (
				<div
					className={"classicyWindowControlBox"}
					{...{ [CLASSICY_PART_ATTRIBUTE.control]: "collapse" }}
				>
					{/* biome-ignore lint/a11y/useSemanticElements: custom window control styled as pixel-precise box */}
					<div
						className={"classicyWindowCollapseBox"}
						role="button"
						aria-label="Collapse"
						tabIndex={0}
						onMouseDown={keepKeyboardFocus}
						onClick={onCollapse}
						onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
							if (!isPressKey(e)) return;
							if (onCollapseKey) onCollapseKey();
							else e.currentTarget.click();
						}}
					></div>
				</div>
			)}
		</div>
	);
};
