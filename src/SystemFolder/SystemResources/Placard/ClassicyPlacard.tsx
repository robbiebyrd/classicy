import "./ClassicyPlacard.scss";
import classNames from "classnames";
import {
	type CSSProperties,
	type FC as FunctionalComponent,
	type KeyboardEvent,
	type MouseEvent,
	type MouseEventHandler,
	type PropsWithChildren,
	type RefObject,
	useContext,
	useEffect,
	useRef,
	useState,
} from "react";
import { useClassicyAppearance } from "@/Appearance/useClassicyAppearance";
import { withClassicyAppearanceInput } from "@/Appearance/useClassicyAppearanceInput.internal";
import { classicyStateClasses } from "@/Appearance/vocabulary/ClassicyVocabulary";
import {
	useClassicyKeyPress,
	useClassicyPointerPress,
} from "@/SystemFolder/SystemResources/File/ClassicyPointerStreamLost.internal";
import { useClassicyMenuStatusText } from "@/SystemFolder/SystemResources/Menu/ClassicyMenuStatusText.internal";
import { ClassicyWindowActiveContext } from "@/SystemFolder/SystemResources/Window/ClassicyWindowActiveContext";

export type ClassicyPlacardMenuItem = {
	/** Value passed to `onSelect` when the item is chosen. */
	id: string;
	/** Item label. */
	title: string;
	/** Dimmed and not choosable. */
	disabled?: boolean;
};

type ClassicyPlacardProps = PropsWithChildren<{
	/** Disabled placards dim and ignore interaction. Defaults to `false`. */
	disabled?: boolean;
	/**
	 * When provided the placard behaves as a pop-up affordance: it shows a
	 * down-arrow and opens a small menu of these items on click.
	 */
	menuItems?: ClassicyPlacardMenuItem[];
	/** Fired when the placard itself is clicked (interactive placards). */
	onClick?: MouseEventHandler<HTMLElement>;
	/** Fired with the id of a chosen pop-up menu item. */
	onSelect?: (id: string) => void;
	/**
	 * Make it the window's status bar for the menus' help (WIG Ch.12 "Status
	 * Bar Messages", pp.276-277, Figure 12.7): under a package whose
	 * `layout.menu.itemHelp` is `"statusBar"` (Windows 98), while a menu is
	 * shown and the placard's window is active (or it is in none), it shows
	 * the highlighted item's help (`ClassicyMenuItem.balloon.content`, or
	 * `disabledContent` while the item is disabled), or nothing for an item
	 * with none, in place of its children, until the menu closes. Defaults
	 * to `false`; under any other package it never changes.
	 */
	menuStatus?: boolean;
	/** Extra class names, merged onto the root element after the component's own. */
	className?: string;
	/** Inline style, merged onto the root element after the component's own. */
	style?: CSSProperties;
}>;

/**
 * A Platinum placard (HIGOS8 Ch.2 "Placards", p.46): a small beveled
 * information panel, normally pinned to a document window's bottom-left
 * corner beside the horizontal scroll bar — pass it as `ClassicyWindow`'s
 * `placard` prop to put it there. Its children are the displayed text, such
 * as an item count or the current magnification.
 *
 * It has three looks: normal, pressed and disabled. A plain placard is
 * static information (a `<div>`). Given `onClick` or `menuItems` it becomes
 * a `<button>` that plays the button click sounds (the appearance package's
 * press/release hooks); with `menuItems` it shows a down-arrow and opens a
 * small menu (closed by an outside click) whose choice is reported through
 * `onSelect`.
 *
 * ```tsx
 * <ClassicyWindow
 *     id="doc" appId={appId}
 *     placard={
 *         <ClassicyPlacard menuItems={zoomItems} onSelect={setZoom}>100%</ClassicyPlacard>
 *     }
 * />
 * ```
 */
export const ClassicyPlacard: FunctionalComponent<ClassicyPlacardProps> = ({
	disabled = false,
	menuItems,
	onClick,
	onSelect,
	menuStatus = false,
	children,
	className,
	style,
}) => {
	const hasMenu = Array.isArray(menuItems) && menuItems.length > 0;
	// The menus' status text in its children's place (`menuStatus`), in the
	// active window only; `null` (no menu giving it shown) keeps them.
	const statusText = useClassicyMenuStatusText(menuStatus);
	const windowActive = useContext(ClassicyWindowActiveContext);
	const showsStatus = statusText !== null && windowActive !== false;
	const interactive = !disabled && (hasMenu || Boolean(onClick));

	const [pressed, setPressed] = useState(false);
	const [open, setOpen] = useState(false);
	// The menu's one tracked row (the `hover` state, which the package
	// draws): the row the pointer last reached or the keyboard last focused,
	// whichever came last, never both, as a menu tracks one item. Leaving
	// the menu hands it back to the row holding the focus, if any.
	const [trackedId, setTrackedId] = useState<string | null>(null);
	const menuRef = useRef<HTMLUListElement>(null);
	const rootRef = useRef<HTMLDivElement>(null);
	// The element carrying `.classicyPlacard`: a <button> when interactive,
	// otherwise a <div>.
	const placardRef = useRef<HTMLElement>(null);
	const appearance = useClassicyAppearance(
		"Placard",
		{
			disabled,
			// A disabled placard never reads as pressed.
			pressed: !disabled && (pressed || open),
		},
		placardRef,
	);
	const emitAppearance = appearance.emit;
	// `close` follows the menu going away, whichever path dismissed it (a
	// pick, a second click, an outside press).
	const wasOpenRef = useRef(open);
	useEffect(() => {
		if (wasOpenRef.current === open) return;
		wasOpenRef.current = open;
		if (!open) emitAppearance("close", withClassicyAppearanceInput());
	}, [open, emitAppearance]);

	// Close the pop-up menu on any outside click.
	useEffect(() => {
		if (!open) return;
		const onDocClick = (e: globalThis.MouseEvent) => {
			if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
				setOpen(false);
			}
		};
		document.addEventListener("mousedown", onDocClick);
		return () => document.removeEventListener("mousedown", onDocClick);
	}, [open]);

	const handleClick = (e: MouseEvent<HTMLElement>) => {
		if (disabled) return;
		appearance.emit("click", withClassicyAppearanceInput({ menu: hasMenu }));
		if (hasMenu) {
			setTrackedId(null);
			setOpen((o) => !o);
			if (!open) appearance.emit("open", withClassicyAppearanceInput());
		}
		if (onClick) onClick(e);
	};

	// Return and Space press and release the placard like the mouse does (the
	// browser turns them into the click). A key press ends in one `release`
	// too: at its keyup, or canceled, when the window loses focus (lost) or
	// focus leaves the placard first; a canceled press's late keyup is
	// prevented, so the browser clicks nothing for it.
	const { watchKeyPress, releaseKey } = useClassicyKeyPress(placardRef);
	const isActivationKey = (key: string) => key === "Enter" || key === " ";
	const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
		if (!e.repeat && isActivationKey(e.key)) {
			appearance.emit("press", withClassicyAppearanceInput());
			watchKeyPress(e.key, (lost) =>
				appearance.emit("release", {
					input: "keyboard",
					lost,
					canceled: true,
				}),
			);
		}
	};
	const handleKeyUp = (e: KeyboardEvent<HTMLElement>) => {
		if (isActivationKey(e.key) && releaseKey(e))
			appearance.emit(
				"release",
				withClassicyAppearanceInput({ lost: false, canceled: false }),
			);
	};

	// A mouse press ends in exactly one `release`: over the placard, let go
	// elsewhere (`canceled`), or, when its pointer stream is lost (the window
	// blurs, a pointercancel, the page is hidden), lost.
	const { watchPress, releasedOver } = useClassicyPointerPress();

	// The pointer off a row: the tracking goes back to the row holding the
	// keyboard focus, else to none.
	const leaveRow = () => {
		const rows = Array.from(
			menuRef.current?.querySelectorAll(".classicyPlacardMenuItem") ?? [],
		);
		const focused = rows.indexOf(document.activeElement as Element);
		setTrackedId(menuItems?.[focused]?.id ?? null);
	};

	const handleSelect = (item: ClassicyPlacardMenuItem) => {
		if (item.disabled) return;
		setOpen(false);
		if (onSelect) onSelect(item.id);
	};

	const commonProps = {
		className: classNames("classicyPlacard", appearance.className, {
			classicyPlacardInteractive: interactive,
			classicyPlacardHasMenu: hasMenu,
		}),
		style: appearance.style,
	};

	const body = (
		<>
			<span className="classicyPlacardContent">
				{showsStatus ? statusText : children}
			</span>
			{hasMenu && <span className="classicyPlacardArrow" aria-hidden={true} />}
		</>
	);

	return (
		<div
			className={classNames("classicyPlacardHolder", className)}
			style={style}
			ref={rootRef}
		>
			{interactive ? (
				<button
					{...appearance.attrs}
					ref={placardRef as RefObject<HTMLButtonElement | null>}
					type="button"
					tabIndex={0}
					disabled={disabled}
					aria-haspopup={hasMenu ? "menu" : undefined}
					aria-expanded={hasMenu ? open : undefined}
					{...commonProps}
					onClick={handleClick}
					onKeyDown={handleKeyDown}
					onKeyUp={handleKeyUp}
					// Pointer-only by construction: a key pressed while the mouse
					// is held must not make the release read as keyboard input.
					onMouseDown={() => {
						setPressed(true);
						appearance.emit("press", { input: "pointer" });
						watchPress({
							isOver: (target) =>
								target instanceof Node &&
								!!placardRef.current?.contains(target),
							onRelease: (canceled) => {
								setPressed(false);
								appearance.emit("release", {
									input: "pointer",
									lost: false,
									canceled,
								});
							},
							onLost: () => {
								setPressed(false);
								appearance.emit("release", {
									input: "pointer",
									lost: true,
									canceled: true,
								});
							},
						});
					}}
					// A release here with no press of its own behind it (pressed
					// elsewhere); the press's own release was reported above.
					onMouseUp={(e) => {
						setPressed(false);
						if (releasedOver(e.nativeEvent)) return;
						appearance.emit("release", {
							input: "pointer",
							lost: false,
							canceled: false,
						});
					}}
					onMouseLeave={() => setPressed(false)}
				>
					{body}
				</button>
			) : (
				<div
					{...appearance.attrs}
					ref={placardRef as RefObject<HTMLDivElement | null>}
					{...commonProps}
				>
					{body}
				</div>
			)}
			{hasMenu && open && (
				// biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: <ul> hosting menuitems requires role="menu" per the ARIA menu pattern
				<ul className="classicyPlacardMenu" role="menu" ref={menuRef}>
					{menuItems?.map((item) => (
						<li
							key={item.id}
							role="none"
							// On the row's <li>: a disabled <button> hears no pointer
							// events, and a package may browse dimmed items (Windows).
							onMouseEnter={() => setTrackedId(item.id)}
							onMouseLeave={leaveRow}
						>
							<button
								type="button"
								role="menuitem"
								className={classNames(
									"classicyPlacardMenuItem",
									classicyStateClasses({ hover: trackedId === item.id }),
								)}
								disabled={item.disabled}
								onFocus={() => setTrackedId(item.id)}
								onClick={() => handleSelect(item)}
							>
								{item.title}
							</button>
						</li>
					))}
				</ul>
			)}
		</div>
	);
};
