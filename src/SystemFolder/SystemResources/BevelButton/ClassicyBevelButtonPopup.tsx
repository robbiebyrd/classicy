import "@/SystemFolder/SystemResources/Menu/ClassicyMenu.scss";
import classNames from "classnames";
import {
	type CSSProperties,
	type FC as FunctionalComponent,
	type KeyboardEvent,
	type MouseEvent as ReactMouseEvent,
	type ReactNode,
	type RefObject,
	useContext,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { classicyStateClasses } from "@/Appearance/vocabulary/ClassicyVocabulary";
import {
	CLASSICY_BEVEL_POPUP_ANY_MENU_ITEM_SELECTOR,
	CLASSICY_BEVEL_POPUP_MENU_ITEM_SELECTOR,
	classicyBevelPopupShownItems,
} from "@/SystemFolder/SystemResources/BevelButton/ClassicyBevelButtonPopupItems.internal";
import {
	type ClassicyBevelPopupAlign,
	type ClassicyBevelPopupRect,
	type ClassicyBevelPopupSide,
	classicyBevelPopupPlacement,
} from "@/SystemFolder/SystemResources/BevelButton/ClassicyBevelButtonPopupPlacement";
import { classicyActiveUiScale } from "@/SystemFolder/SystemResources/Desktop/ClassicyUiScale";
import {
	ClassicyMenu,
	type ClassicyMenuItem,
} from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import {
	classicyMenuBounds,
	classicyMenuInkBox,
	classicyMenuWholePixel,
} from "@/SystemFolder/SystemResources/Menu/ClassicyMenuPlacement.internal";
import { ClassicyMenuProvider } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuProvider";
import { ClassicyMenuScrollMarginContext } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuScrollMargin.internal";
import { ClassicyMenuStatusContext } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuStatusText.internal";
import { ClassicyWindowActiveContext } from "@/SystemFolder/SystemResources/Window/ClassicyWindowActiveContext";

// A panel (non-menu surface) gives keyboard focus to its first control.
const PANEL_FOCUS_SELECTOR =
	'[tabindex]:not([tabindex="-1"]), input, button, select, textarea';

type ClassicyBevelButtonPopupProps = {
	/** DOM id of the surface; the button points `aria-controls` at it. */
	id: string;
	/** The rect to place against (the button's, adjusted by any anchor inset). */
	anchor: ClassicyBevelPopupRect;
	/** Preferred side (`below` or `right`); flips when there is no room. */
	side: ClassicyBevelPopupSide;
	/** Edge alignment against the anchor (`start` or `center`). */
	align?: ClassicyBevelPopupAlign;
	/** A menu (HIG Figure 2-15)… */
	menuItems?: ClassicyMenuItem[];
	/** …or any other surface, such as a slider (HIG Figure 2-16). */
	content?: ReactNode;
	/**
	 * Drawn as the surface root's first child, before the menu or panel: the
	 * Windows Start menu's vertical banner (plan 0020-w98 §3). Placement
	 * measures the whole surface, so it is placed with what it holds. Absent
	 * (every other surface), the surface's DOM is as it was.
	 */
	aside?: ReactNode;
	/**
	 * How far its menu's scroll cap keeps the list from the bottom of the
	 * menu bounds, in px. Absent (every surface but the Windows shell's),
	 * the pop-up menus' 4, as before. The taskbar's Start menu and tray
	 * pop-ups pass 0: they sit flush on the taskbar band's top edge, which
	 * the bounds end at, so a menu that fits there is drawn whole rather
	 * than capped by the margin into scrolling (plan 0020-w98 §2). Its
	 * submenus keep the same margin.
	 */
	menuScrollMargin?: number;
	/** Accessible name for the menu or panel. */
	label?: string;
	/** Move focus onto the first enabled item — set when opened by keyboard. */
	focusFirstItem?: boolean;
	/**
	 * Its menu takes the keyboard as Windows' menu loop does (the Windows
	 * shell's Start menu and tray pop-ups, plan 0020-w98): the arrow keys
	 * walk the items shown, dimmed ones included (Wine's
	 * `MENU_MoveSelection` passes over separators alone), from wherever the
	 * focus is, Down selecting the first item and Up the last while the focus
	 * is outside the menu (`focusFirstItem` focuses the first item, dimmed or
	 * not); and the menu never closes for idleness (the 15-second close is
	 * the Mac's sticky menus', HIGOS8 p.92). Absent (every other surface),
	 * the arrows walk the enabled items from inside the menu and an idle menu
	 * closes after 15 seconds, as before. A panel (`content`) ignores it.
	 */
	keyboard?: boolean;
	/** The owning button: a press on it toggles the popup, so it is not "outside". */
	buttonRef: RefObject<HTMLButtonElement | null>;
	/** Called when the surface should close (item chosen, Escape, outside press, scroll, resize). */
	onClose: () => void;
	/** Extra class names, merged onto the surface's root after the component's own. */
	className?: string;
	/**
	 * Inline style, merged onto the surface's root after the component's own. A
	 * `left`/`top`/`visibility` here overrides the measured placement.
	 */
	style?: CSSProperties;
};

/**
 * The surface a pop-up bevel button reveals: a Platinum menu built from the
 * shared menu components (checkmarks, separators, submenus and the sticky-menu
 * idle close all come with them), or an arbitrary panel. Rendered into a
 * fixed-position portal beside the button and dismissed by a press outside,
 * Escape, scrolling or resizing — the same rules as ClassicyPopUpMenu.
 */
export const ClassicyBevelButtonPopup: FunctionalComponent<
	ClassicyBevelButtonPopupProps
> = ({
	id,
	anchor,
	side,
	align = "start",
	menuItems,
	content,
	aside,
	menuScrollMargin,
	label,
	focusFirstItem = false,
	keyboard = false,
	buttonRef,
	onClose,
	className,
	style: consumerStyle,
}) => {
	const wrapperRef = useRef<HTMLDivElement>(null);
	// The keyboard, not the pointer, moved focus among the items last: the
	// surface carries the `focused` state until the pointer itself moves, so
	// a package can draw the keyboard's item alone meanwhile, and the
	// pointer's item alone after it (Platinum's `_BevelButton.scss`).
	const [keyboardLed, setKeyboardLed] = useState(false);
	const pointerAtRef = useRef<{ x: number; y: number } | null>(null);
	const onMenuMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
		const at = pointerAtRef.current;
		pointerAtRef.current = { x: e.clientX, y: e.clientY };
		// Not the browser's re-dispatch over content that moved under a
		// resting pointer.
		if (keyboardLed && (!at || at.x !== e.clientX || at.y !== e.clientY))
			setKeyboardLed(false);
	};
	// In a window (its React tree's), not the taskbar's or Control Strip's.
	const inWindow = useContext(ClassicyWindowActiveContext) !== undefined;
	// Null until measured: the first paint is hidden so the popup never flashes
	// at an unplaced position.
	const [position, setPosition] = useState<{
		left: number;
		top: number;
	} | null>(null);

	// It keeps to what shows of its desktop on both axes, its frame's shadow
	// included (the menu list's, or a panel's own), as a menu bar's
	// pull-down does.
	useLayoutEffect(() => {
		const el = wrapperRef.current;
		if (!el) return;
		const frame = el.getBoundingClientRect();
		const list = el.querySelector(":scope > .classicyMenuWrapper > ul");
		const ink = classicyMenuInkBox(
			el,
			list,
			list?.parentElement?.querySelector(":scope > .classicyMenuScrollShadow"),
		);
		const bounds = classicyMenuBounds(el);
		const inks = {
			inkLeft: ink ? Math.max(frame.left - ink.left, 0) : 0,
			inkTop: ink ? Math.max(frame.top - ink.top, 0) : 0,
			inkRight: ink ? Math.max(ink.right - frame.right, 0) : 0,
			inkBottom: ink ? Math.max(ink.bottom - frame.bottom, 0) : 0,
		};
		const placed = classicyBevelPopupPlacement(
			anchor,
			{ width: frame.width, height: frame.height },
			{ width: window.innerWidth, height: window.innerHeight },
			side,
			align,
			{ ...bounds, ...inks },
		);
		// On whole pixels that keep it inside.
		setPosition({
			left: classicyMenuWholePixel(
				placed.left,
				frame.width,
				inks.inkLeft,
				inks.inkRight,
				bounds.left,
				bounds.right,
			),
			top: classicyMenuWholePixel(
				placed.top,
				frame.height,
				inks.inkTop,
				inks.inkBottom,
				bounds.top,
				bounds.bottom,
			),
		});
	}, [anchor, side, align]);

	useLayoutEffect(() => {
		if (!focusFirstItem || !position) return;
		const first = wrapperRef.current?.querySelector<HTMLElement>(
			menuItems
				? keyboard
					? CLASSICY_BEVEL_POPUP_ANY_MENU_ITEM_SELECTOR
					: CLASSICY_BEVEL_POPUP_MENU_ITEM_SELECTOR
				: PANEL_FOCUS_SELECTOR,
		);
		first?.focus();
		if (first) setKeyboardLed(true);
	}, [focusFirstItem, position, menuItems, keyboard]);

	// `keyboard`: the arrows reach the menu from outside it too (its button,
	// or the page after CTRL+ESC), as Windows' menu loop takes them; inside
	// it, `onMenuKeyDown` walks them.
	const walksFromOutside = keyboard && menuItems !== undefined;
	useEffect(() => {
		if (!walksFromOutside) return;
		const onKeyDown = (e: globalThis.KeyboardEvent) => {
			if (e.defaultPrevented) return;
			if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
			if (e.altKey || e.ctrlKey || e.metaKey) return;
			const surface = wrapperRef.current;
			if (!surface || surface.contains(document.activeElement)) return;
			const items = classicyBevelPopupShownItems(surface, { dimmed: true });
			if (items.length === 0) return;
			e.preventDefault();
			items[e.key === "ArrowDown" ? 0 : items.length - 1].focus();
			setKeyboardLed(true);
		};
		document.addEventListener("keydown", onKeyDown);
		return () => document.removeEventListener("keydown", onKeyDown);
	}, [walksFromOutside]);

	useEffect(() => {
		const onPointerDown = (e: MouseEvent) => {
			const target = e.target as Node;
			if (
				wrapperRef.current?.contains(target) ||
				buttonRef.current?.contains(target)
			) {
				return;
			}
			onClose();
		};
		const onKeyDown = (e: globalThis.KeyboardEvent) => {
			// A menu's own Escape (ClassicyMenu closes a submenu first, then
			// this surface, through its provider's onClose) is already handled.
			if (e.defaultPrevented) return;
			if (e.key === "Escape") {
				e.preventDefault();
				onClose();
			}
		};
		// A fixed-position portal cannot follow its button, so anything that
		// moves the button closes the popup — except scrolling inside the popup.
		const onScroll = (e: Event) => {
			const target = e.target;
			if (target instanceof Node && wrapperRef.current?.contains(target)) {
				return;
			}
			onClose();
		};
		document.addEventListener("mousedown", onPointerDown);
		document.addEventListener("keydown", onKeyDown);
		window.addEventListener("scroll", onScroll, true);
		window.addEventListener("resize", onClose);
		return () => {
			document.removeEventListener("mousedown", onPointerDown);
			document.removeEventListener("keydown", onKeyDown);
			window.removeEventListener("scroll", onScroll, true);
			window.removeEventListener("resize", onClose);
		};
	}, [buttonRef, onClose]);

	// Menu items keep focus off the button, so arrow keys walk them here,
	// unless the menu walked them already: ClassicyMenu takes the keys for
	// every menu it roots (dimmed items passed over, as here, unless the
	// package's `layout.menu.disabledItems` browses them). Only the items
	// shown: a closed submenu's (drawn `display: none`, which takes no
	// focus) are passed over rather than walked into.
	const onMenuKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
		if (e.defaultPrevented) return;
		if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
		const items = classicyBevelPopupShownItems(wrapperRef.current, {
			dimmed: keyboard,
		});
		if (items.length === 0) return;
		e.preventDefault();
		const current = items.indexOf(document.activeElement as HTMLElement);
		const step = e.key === "ArrowDown" ? 1 : -1;
		const next =
			current < 0
				? step === 1
					? 0
					: items.length - 1
				: (current + step + items.length) % items.length;
		items[next].focus();
		setKeyboardLed(true);
	};

	// On whole pixels: a menu's frame and shadow placed a fraction across
	// blend their one-pixel columns (Firefox). The popup is a fixed portal
	// inside the zoomed desktop (#365), which scales a fixed element's lengths
	// by the whole-interface scale; its placement is measured in that scaled
	// viewport's space, so convert to layout px (÷ scale), landing on the same
	// whole viewport pixel. A no-op at life size.
	const uiScale = classicyActiveUiScale();
	const style = {
		left: Math.round(position?.left ?? anchor.left) / uiScale,
		top: Math.round(position?.top ?? anchor.bottom) / uiScale,
		visibility: position ? undefined : ("hidden" as const),
		...consumerStyle,
	};

	// Its items give the menus' status text (`layout.menu.itemHelp`) only in
	// a window: the taskbar's and the Control Strip's pop-ups belong to no
	// window's status bar.
	const menu = menuItems ? (
		<ClassicyMenuStatusContext.Provider value={inWindow}>
			<ClassicyMenu
				name={id}
				menuItems={menuItems}
				navClass="classicyContextMenu"
				subNavClass="classicyContextSubMenu"
			/>
		</ClassicyMenuStatusContext.Provider>
	) : null;

	const surface = menuItems ? (
		<ClassicyMenuProvider
			onClose={onClose}
			startActive={true}
			// Windows' menu loop waits for the user: no idle close.
			{...(keyboard ? { idleTimeoutMs: 0 } : {})}
		>
			<div
				ref={wrapperRef}
				id={id}
				role="menu"
				aria-label={label}
				className={classNames(
					"classicyBevelButtonPopup",
					classicyStateClasses({ focused: keyboardLed }),
					className,
				)}
				style={style}
				onKeyDown={onMenuKeyDown}
				onMouseMove={onMenuMouseMove}
			>
				{aside}
				{menuScrollMargin === undefined ? (
					menu
				) : (
					<ClassicyMenuScrollMarginContext.Provider value={menuScrollMargin}>
						{menu}
					</ClassicyMenuScrollMarginContext.Provider>
				)}
			</div>
		</ClassicyMenuProvider>
	) : (
		<div
			ref={wrapperRef}
			id={id}
			role="dialog"
			aria-label={label}
			className={classNames(
				"classicyBevelButtonPopup",
				"classicyBevelButtonPopupPanel",
				className,
			)}
			style={style}
		>
			{aside}
			{content}
		</div>
	);

	return createPortal(
		surface,
		document.getElementById("classicyDesktop") ?? document.body,
	);
};
