import {
	ClassicyControlLabel,
	type ClassicyControlLabelSize,
	type ClassicyLabelPosition,
	labelPositionClass,
} from "@/SystemFolder/SystemResources/ControlLabel/ClassicyControlLabel";
import "./ClassicyPopUpMenu.scss";
import classNames from "classnames";
import {
	type ChangeEvent,
	type CSSProperties,
	Fragment,
	type FC as FunctionalComponent,
	type KeyboardEvent,
	useCallback,
	useEffect,
	useId,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { useClassicyAppearance } from "@/Appearance/useClassicyAppearance";
import { withClassicyAppearanceInput } from "@/Appearance/useClassicyAppearanceInput.internal";
import { classicyStateClasses } from "@/Appearance/vocabulary/ClassicyVocabulary";
import { readClassicyThemeVar } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetricReader";
import { useClassicyAnalytics } from "@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics";
import { classicyActiveUiScale } from "@/SystemFolder/SystemResources/Desktop/ClassicyUiScale";
import { ClassicyIconImage } from "@/SystemFolder/SystemResources/Icon/ClassicyIconImage.internal";
import {
	classicyMenuBounds,
	classicyMenuListLeft,
	classicyMenuListPinTop,
} from "@/SystemFolder/SystemResources/Menu/ClassicyMenuPlacement.internal";
import { useClassicyMenuScrollArrows } from "@/SystemFolder/SystemResources/Menu/useClassicyMenuScrollArrows.internal";
import { useClassicyPatternOrigin } from "@/SystemFolder/SystemResources/PatternOrigin/ClassicyPatternOrigin.internal";
import {
	type ClassicyPopUpMenuPlacementResult,
	classicyPopUpMenuPlacement,
} from "@/SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenuPlacement";
import { ClassicySeparator } from "@/SystemFolder/SystemResources/Separator/ClassicySeparator";

const PLACEHOLDER_VALUE = "__classicy_placeholder__";

/** Control size: the label sizes plus a menu-only `"mini"`. */
export type ClassicyPopUpMenuSize = ClassicyControlLabelSize | "mini";

/** One selectable item of a pop-up menu (the `<option>` equivalent). */
export type ClassicyPopUpMenuOption = {
	/** Value reported to `onChangeFunc` and matched by `selected`. */
	value: string;
	/** Item text, shown in the menu and on the button when selected. */
	label: string;
	/** Optional small icon (URL or data URI) drawn before the label in the menu. */
	icon?: string;
	/**
	 * Draw a divider above this item in the open menu, starting a new group
	 * (HIG7 p.83; Find File's location and date pop-ups). Ignored for the
	 * first item.
	 */
	dividerBefore?: boolean;
	/**
	 * Dim the item: shown, never highlighted or chosen, by the pointer, the
	 * arrow keys or typing (HIG7 p.83; Mac OS 8.1's Find File dims "in the
	 * Finder selection" with no folder selected). Shown on the button when it
	 * is the current choice.
	 */
	disabled?: boolean;
};

/** The `<optgroup>` equivalent: a titled, non-selectable run of options. */
export type ClassicyPopUpMenuOptionGroup = {
	/** Group title, drawn as a non-selectable header. */
	groupLabel: string;
	/** The group's options, indented under its title. */
	options: ClassicyPopUpMenuOption[];
};

export type ClassicyPopUpMenuEntry =
	| ClassicyPopUpMenuOption
	| ClassicyPopUpMenuOptionGroup;

export const isClassicyPopUpMenuOptionGroup = (
	entry: ClassicyPopUpMenuEntry,
): entry is ClassicyPopUpMenuOptionGroup => "groupLabel" in entry;

const isOptionGroup = isClassicyPopUpMenuOptionGroup;

// Rendering walks display rows (headers interleaved with options); every
// other piece of logic — highlight, type-ahead, commit, Home/End — indexes
// the flat option list, so group headers can never be highlighted or
// selected and the keyboard math is identical to the ungrouped case.
// ClassicyComboBox renders the same rows, so this is shared.
export type ClassicyPopUpMenuRow =
	| { kind: "header"; label: string }
	| {
			kind: "option";
			option: ClassicyPopUpMenuOption;
			flatIndex: number;
			grouped: boolean;
	  };

export const normalizeClassicyPopUpMenuEntries = (
	entries: ClassicyPopUpMenuEntry[],
): { rows: ClassicyPopUpMenuRow[]; flatOptions: ClassicyPopUpMenuOption[] } => {
	const rows: ClassicyPopUpMenuRow[] = [];
	const flatOptions: ClassicyPopUpMenuOption[] = [];
	for (const entry of entries) {
		if (isOptionGroup(entry)) {
			rows.push({ kind: "header", label: entry.groupLabel });
			for (const option of entry.options) {
				rows.push({
					kind: "option",
					option,
					flatIndex: flatOptions.length,
					grouped: true,
				});
				flatOptions.push(option);
			}
		} else {
			rows.push({
				kind: "option",
				option: entry,
				flatIndex: flatOptions.length,
				grouped: false,
			});
			flatOptions.push(entry);
		}
	}
	return { rows, flatOptions };
};

type classicyPopUpMenuProps = {
	/** Id of the pop-up button (the control itself); links the label to it. */
	id: string;
	/** Visible label text; also the button's accessible name. */
	label?: string;
	/** Where the label sits relative to the button. Defaults to `"above"`. */
	labelPosition?: ClassicyLabelPosition;
	/** Label text size. Omit it to follow `size` (`"mini"` → `"small"`). */
	labelSize?: ClassicyControlLabelSize;
	/** Options and/or `{ groupLabel, options }` groups (`<optgroup>`-style titled runs). */
	options: ClassicyPopUpMenuEntry[];
	/**
	 * Value of the current item. Seeds the menu's own selection and re-syncs it
	 * whenever this prop changes.
	 */
	selected?: string;
	/** Text shown on the button until an item is chosen (no item is checked). */
	placeholder?: string;
	/** Button size. Defaults to `"medium"`. */
	size?: ClassicyPopUpMenuSize;
	/**
	 * Called when the user picks a different item (re-picking the current one
	 * is not a change). Receives a synthesized `{ target: { value } }` event, so
	 * handlers written for a native `<select>` keep working.
	 */
	onChangeFunc?: (e: ChangeEvent<HTMLSelectElement>) => void;
	/** Extra class on the pop-up wrapper. */
	className?: string;
	/** Inline style on the same element as `className` (the pop-up box, not the outer label wrapper). */
	style?: CSSProperties;
	/** Disables the button. Defaults to `false`. */
	disabled?: boolean;
	/**
	 * Keep the choices out of analytics: the `selected` event still fires,
	 * without the item chosen, the options or the current choice (Find
	 * File's location pop-up names the user's disks). Defaults to `false`.
	 */
	analyticsPrivate?: boolean;
	/**
	 * Report a re-pick of the current item to `onChangeFunc` too, for a menu
	 * whose choice is an action as well as a setting (Date & Time's Region,
	 * whose one region puts its formats back when chosen again). Defaults to
	 * `false`, a native `<select>`'s behavior.
	 */
	reportRepick?: boolean;
};

/**
 * The `<select>` / `<option>` equivalent: a Platinum pop-up menu button
 * (HIGOS8 Ch.2 "Pop-Up Menu Buttons", p.26) showing the current choice and
 * the double-triangle indicator. It is an ARIA combobox + listbox — there is
 * no native `<select>` underneath — rendered through a portal into
 * `#classicyDesktop`, so the menu is never clipped by its window.
 *
 * Opening it puts the current (checkmarked) item over the button, scrolling a
 * long list so the selection still lands there (Mac OS 8 aligned pop-up,
 * HIGOS8 p.33); a placeholder menu grows down, or flips up when there is no
 * room. Keyboard: Space/Enter/arrows open it, arrows/Home/End move the
 * highlight, Enter/Space commit, Escape closes, and typing jumps to a
 * matching label (type-ahead). Each change is reported to analytics as a
 * `selected` event. Single-select only — use `ClassicyListBox` for several
 * values, or `ClassicyComboBox` when the user may type their own.
 *
 * ```tsx
 * <ClassicyPopUpMenu id="font" label="Font:" labelPosition="left"
 *     selected={font} options={fonts}
 *     onChangeFunc={(e) => setFont(e.target.value)} />
 * ```
 */
export const ClassicyPopUpMenu: FunctionalComponent<classicyPopUpMenuProps> = ({
	id,
	label,
	labelPosition = "above",
	labelSize,
	options,
	selected,
	placeholder,
	className: extraClassName,
	style: extraStyle,
	size = "medium",
	onChangeFunc,
	disabled = false,
	analyticsPrivate = false,
	reportRepick = false,
}) => {
	// For the control label, "mini" maps to "small" — "mini" is a menu-only size
	const controlLabelSize: ClassicyControlLabelSize =
		labelSize ?? (size === "mini" ? "small" : size);

	const [selectedItem, setSelectedItem] = useState(
		selected ?? (placeholder ? PLACEHOLDER_VALUE : undefined),
	);
	// biome-ignore lint/correctness/useExhaustiveDependencies: placeholder is intentionally excluded — it does not change after mount
	useEffect(() => {
		setSelectedItem(selected ?? (placeholder ? PLACEHOLDER_VALUE : undefined));
	}, [selected]);

	const [open, setOpen] = useState(false);
	const [highlight, setHighlight] = useState<number>(-1);
	const [menuRect, setMenuRect] = useState<DOMRect | null>(null);
	// Null until the open menu has been measured; the first (unmeasured) paint
	// falls back to growing downward under the stylesheet's height cap.
	const [placement, setPlacement] =
		useState<ClassicyPopUpMenuPlacementResult | null>(null);
	// Across, once measured: under the button's left side, or where that
	// would pass the desktop's right edge, its right side under the button's
	// right side, pinned inside the desktop (ClassicyMenuPlacement).
	const [menuLeft, setMenuLeft] = useState<number | null>(null);
	// Down, when its 64 px floor still passes the bounds (a very short
	// desktop): the top that pins it inside, measured once it is placed.
	const [menuPinTop, setMenuPinTop] = useState<number | null>(null);

	const wrapperRef = useRef<HTMLDivElement>(null);
	const buttonRef = useRef<HTMLButtonElement>(null);
	const listRef = useRef<HTMLDivElement>(null);
	// The frame's and the triangle's patterns laid from a fixed origin, where
	// the package declares one (`layout.patternOrigin.PopUpMenu`, System 7).
	const indicatorRef = useRef<HTMLSpanElement>(null);
	useClassicyPatternOrigin("PopUpMenu", buttonRef, indicatorRef);
	// A long list scrolls by its indicators (HIG7 p.83: a pop-up menu
	// "scrolls like other menus"), never by a scroll bar.
	const scrollArrows = useClassicyMenuScrollArrows(listRef, {
		rowSelector: '[role="option"]',
		// Over the list (5000) in the portal they share.
		zIndex: 5001,
	});
	const resetScrollArrows = scrollArrows.reset;
	const measureScrollArrows = scrollArrows.measure;
	const scrollArrowsContain = scrollArrows.contains;
	const typeaheadBufferRef = useRef("");
	const typeaheadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const reactId = useId();
	const appearance = useClassicyAppearance(
		"PopUpMenu",
		{ disabled, open },
		wrapperRef,
	);
	const emitAppearance = appearance.emit;
	// `close` follows the menu going away, whichever path dismissed it, and
	// so comes after the `change` a pick emits.
	const wasOpenRef = useRef(open);
	useEffect(() => {
		if (wasOpenRef.current === open) return;
		wasOpenRef.current = open;
		if (!open) emitAppearance("close", withClassicyAppearanceInput());
	}, [open, emitAppearance]);

	const { track } = useClassicyAnalytics();

	const { rows, flatOptions } = useMemo(
		() => normalizeClassicyPopUpMenuEntries(options),
		[options],
	);

	const selectedOption = flatOptions.find((o) => o.value === selectedItem);
	const currentLabel = selectedOption
		? selectedOption.label
		: (placeholder ?? "");
	const currentIndex = flatOptions.findIndex((o) => o.value === selectedItem);

	/** Whether the item at `index` can be highlighted and chosen. */
	const choosable = useCallback(
		(index: number) =>
			index >= 0 &&
			index < flatOptions.length &&
			flatOptions[index]?.disabled !== true,
		[flatOptions],
	);
	/** The nearest item that can be chosen from `from`, stepping by `step`. */
	const nextChoosable = useCallback(
		(from: number, step: 1 | -1): number => {
			for (let i = from; i >= 0 && i < flatOptions.length; i += step) {
				if (choosable(i)) return i;
			}
			return -1;
		},
		[flatOptions, choosable],
	);

	const optionId = (index: number) => `${reactId}-opt-${index}`;
	const listId = `${reactId}-list`;

	const emitChange = useCallback(
		(value: string) => {
			if (value === PLACEHOLDER_VALUE) return;
			setSelectedItem(value);
			emitAppearance("change", withClassicyAppearanceInput({ value }));
			track(
				"selected",
				analyticsPrivate
					? { type: "ClassicyPopUpMenu", id, label }
					: {
							type: "ClassicyPopUpMenu",
							itemId: value,
							id,
							label,
							options,
							selected,
						},
			);
			if (onChangeFunc) {
				// Synthesize a `{ target: { value } }`-shaped event so consumers
				// written against the old native <select> API keep working.
				const evt = {
					target: { value },
					currentTarget: { value },
				} as unknown as ChangeEvent<HTMLSelectElement>;
				onChangeFunc(evt);
			}
		},
		[
			onChangeFunc,
			track,
			id,
			label,
			options,
			selected,
			emitAppearance,
			analyticsPrivate,
		],
	);

	const closeMenu = useCallback(() => {
		setOpen(false);
		setHighlight(-1);
		setMenuRect(null);
		setPlacement(null);
		setMenuLeft(null);
		setMenuPinTop(null);
		resetScrollArrows();
	}, [resetScrollArrows]);

	const openMenu = useCallback(() => {
		if (disabled) return;
		setHighlight(choosable(currentIndex) ? currentIndex : nextChoosable(0, 1));
		if (buttonRef.current) {
			setMenuRect(buttonRef.current.getBoundingClientRect());
		}
		setOpen(true);
		emitAppearance("open", withClassicyAppearanceInput());
		// Firefox/Safari don't focus a <button> on click (only Chromium does),
		// so without this the keydown handler never runs after a mouse-open.
		buttonRef.current?.focus();
	}, [disabled, currentIndex, emitAppearance, choosable, nextChoosable]);

	// Native-<select>-style type-ahead: accumulate typed chars (reset after
	// 250ms idle) and jump the highlight to the first matching option label.
	const handleTypeahead = useCallback(
		(char: string): boolean => {
			if (typeaheadTimerRef.current) clearTimeout(typeaheadTimerRef.current);
			typeaheadBufferRef.current += char;
			typeaheadTimerRef.current = setTimeout(() => {
				typeaheadBufferRef.current = "";
			}, 250);

			const buffer = typeaheadBufferRef.current.toLowerCase();
			let index = flatOptions.findIndex(
				(o) => !o.disabled && o.label.toLowerCase().startsWith(buffer),
			);
			// If the accumulated buffer no longer matches, fall back to the
			// latest char alone (re-locates the first option with that initial).
			if (index < 0) {
				const last = char.toLowerCase();
				index = flatOptions.findIndex(
					(o) => !o.disabled && o.label.toLowerCase().startsWith(last),
				);
			}
			if (index < 0) return false;

			if (!open) openMenu(); // typing surfaces the menu; never a silent change
			setHighlight(index);
			return true;
		},
		[flatOptions, open, openMenu],
	);

	// Commit a menu selection (mouse or keyboard). Matches native <select>
	// semantics: re-picking the current value simply closes with no onChange.
	const commitIndex = useCallback(
		(index: number) => {
			const option = flatOptions[index];
			closeMenu();
			buttonRef.current?.focus();
			// Let go over a dimmed item, the menu closes with no choice.
			if (!option || option.disabled) return;
			if (option.value === selectedItem && !reportRepick) return;
			emitChange(option.value);
		},
		[flatOptions, selectedItem, emitChange, closeMenu, reportRepick],
	);

	// Close on outside pointer-down (release outside = no change).
	useEffect(() => {
		if (!open) return;
		const onPointerDown = (e: globalThis.MouseEvent) => {
			const target = e.target as Node;
			if (
				!wrapperRef.current?.contains(target) &&
				!listRef.current?.contains(target) &&
				!scrollArrowsContain(target)
			) {
				closeMenu();
			}
		};
		document.addEventListener("mousedown", onPointerDown);
		return () => document.removeEventListener("mousedown", onPointerDown);
	}, [open, closeMenu, scrollArrowsContain]);

	// A fixed-position portal can't follow its button, so dismiss on scroll/
	// resize. `capture: true` catches scrolls in any ancestor, not just window.
	useEffect(() => {
		if (!open) return;
		const dismiss = () => {
			closeMenu();
			buttonRef.current?.focus();
		};
		// Capture propagates window -> target even for non-bubbling `scroll`
		// events, so this listener also sees the menu list scrolling its own
		// overflow. Those scrolls must not dismiss it — the anchor hasn't moved,
		// the user is just browsing the options.
		const onScroll = (e: Event) => {
			// A window/document-targeted scroll is an ancestor scrolling away, and
			// `contains()` rejects a non-Node target, so check before asking.
			const target = e.target;
			if (target instanceof Node && listRef.current?.contains(target)) return;
			dismiss();
		};
		window.addEventListener("scroll", onScroll, true);
		window.addEventListener("resize", dismiss);
		return () => {
			window.removeEventListener("scroll", onScroll, true);
			window.removeEventListener("resize", dismiss);
		};
	}, [open, closeMenu]);

	// Measure the rendered menu and place it. A layout effect runs before paint,
	// so the corrected placement is what the user sees (same approach as
	// ClassicyContextualMenu's horizontal flip). Across, it keeps to the
	// desktop as a menu bar's pull-down does. `scrollHeight` is the unclamped
	// content height, so it stays correct once maxHeight applies. When there is a
	// current selection, its measured geometry drives the Mac OS 8 aligned
	// placement (the selected item opens over the button); with none (placeholder),
	// `selectedMetrics` is null and the menu grows downward as before.
	useLayoutEffect(() => {
		if (!open || !menuRect) return;
		const el = listRef.current;
		if (!el) return;
		// `classicyMenuBounds` and the button's rect come from
		// `getBoundingClientRect`/`window.innerHeight`, which CSS `zoom` scales,
		// so they are in the scaled viewport's space; but `scrollHeight`, an
		// option's `offsetTop`/`offsetHeight` and a computed `--menu-pop-up-max-height`
		// are layout px (`zoom` leaves those alone). Lift the layout-px inputs
		// into viewport space (× scale) so the whole placement is one space and
		// the `lay()` applied to its results below (height included) is correct —
		// otherwise the height cap stays a layout-px constant and the open list's
		// drawn height never grows with the interface scale (#365), so at 2×
		// a short list shows one row between its scroll arrows. A no-op at 1×.
		const scale = classicyActiveUiScale();
		let selectedMetrics: { offsetTop: number; height: number } | null = null;
		if (currentIndex >= 0) {
			const selEl = document.getElementById(`${reactId}-opt-${currentIndex}`);
			if (selEl) {
				selectedMetrics = {
					offsetTop: selEl.offsetTop * scale,
					height: selEl.offsetHeight * scale,
				};
			}
		}
		// Down, between the top and bottom of what shows of the desktop: the
		// policy measures from a screen at 0, so it is given the button's place
		// from the bounds' top, and its `top` is put back. Its 4 px margin
		// holds the list's padding and shadow (slid to the bottom, the frame
		// ends 2 px above it, the shadow on it); a list whose 64 px floor
		// passes the bounds anyway is pinned below.
		const bounds = classicyMenuBounds(buttonRef.current);
		const placed = classicyPopUpMenuPlacement(
			{ top: menuRect.top - bounds.top, bottom: menuRect.bottom - bounds.top },
			el.scrollHeight * scale,
			bounds.bottom - bounds.top,
			selectedMetrics,
			// The theme's cap, read from the button (the list may be portaled
			// out of its themed ancestor) once per opening, lifted into the same
			// scaled-viewport space as the rest of the inputs.
			readClassicyThemeVar(
				"--menu-pop-up-max-height",
				undefined,
				buttonRef.current,
			) * scale,
		);
		setPlacement(
			placed.top === null
				? placed
				: { ...placed, top: placed.top + bounds.top },
		);
		setMenuLeft(classicyMenuListLeft(el, menuRect, bounds));
		setMenuPinTop(null);
	}, [open, menuRect, currentIndex, reactId]);

	// Placed, a list whose 64 px floor still passes the bounds (no room for
	// it above or below the button in a very short desktop) is pinned
	// inside, its top winning.
	useLayoutEffect(() => {
		if (!open || !placement || menuPinTop !== null) return;
		const el = listRef.current;
		if (!el) return;
		const pinned = classicyMenuListPinTop(
			el,
			classicyMenuBounds(buttonRef.current),
		);
		if (pinned !== null) setMenuPinTop(pinned);
	}, [open, placement, menuPinTop]);

	// Apply the aligning scroll once the menu has its final height, so the
	// selected item lands on the button (classic Platinum pop-up). Runs after the
	// placement commit above, so it wins over the highlight's scroll-into-view.
	// Again once a pinned list has moved: its indicators are fixed.
	// biome-ignore lint/correctness/useExhaustiveDependencies: menuPinTop is a trigger, not read: the pin moves the list's box
	useLayoutEffect(() => {
		if (!open || !placement) return;
		const el = listRef.current;
		if (el) el.scrollTop = placement.scrollTop;
		measureScrollArrows();
	}, [open, placement, menuPinTop, measureScrollArrows]);

	// Keyboard navigation moves a highlight, not focus (focus stays on the
	// button for the combobox pattern), so nothing scrolls the active option
	// into view automatically the way focus would.
	useLayoutEffect(() => {
		if (!open || highlight < 0) return;
		const active = document.getElementById(`${reactId}-opt-${highlight}`);
		// Optional call: jsdom does not implement scrollIntoView.
		active?.scrollIntoView?.({ block: "nearest" });
	}, [open, highlight, reactId]);

	useEffect(
		() => () => {
			if (typeaheadTimerRef.current) clearTimeout(typeaheadTimerRef.current);
		},
		[],
	);

	const onButtonKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
		if (disabled) return;
		switch (e.key) {
			case "ArrowDown":
				e.preventDefault();
				if (!open) {
					openMenu();
				} else {
					setHighlight((h) => {
						const next = nextChoosable(h + 1, 1);
						return next < 0 ? h : next;
					});
				}
				break;
			case "ArrowUp":
				e.preventDefault();
				if (!open) {
					openMenu();
				} else {
					setHighlight((h) => {
						// With nothing highlighted (the pointer over a dimmed
						// item), the first item, as before dimmed items.
						if (h < 0) return nextChoosable(0, 1);
						const next = nextChoosable(h - 1, -1);
						return next < 0 ? h : next;
					});
				}
				break;
			case "Enter":
			case " ":
			case "Spacebar":
				e.preventDefault();
				if (!open) {
					openMenu();
				} else if (highlight >= 0) {
					commitIndex(highlight);
				}
				break;
			case "Escape":
				if (open) {
					e.preventDefault();
					closeMenu();
				}
				break;
			case "Home":
				if (open) {
					e.preventDefault();
					setHighlight(nextChoosable(0, 1));
				}
				break;
			case "End":
				if (open) {
					e.preventDefault();
					setHighlight(nextChoosable(flatOptions.length - 1, -1));
				}
				break;
			default: {
				// Single printable char (not Space, not a modifier combo) -> type-ahead.
				const isPrintable =
					e.key.length === 1 &&
					e.key !== " " &&
					!e.altKey &&
					!e.ctrlKey &&
					!e.metaKey;
				if (isPrintable && handleTypeahead(e.key)) {
					e.preventDefault();
				}
				break;
			}
		}
	};

	const sizeClass = `classicyPopUpMenuSize${size.charAt(0).toUpperCase()}${size.slice(1)}`;

	// The fixed-position list portals into the zoomed desktop (#365), which
	// scales a fixed element's CSS lengths by the whole-interface scale; its
	// placement is measured in that scaled viewport's space, so convert each
	// applied length to layout px. A no-op at life size.
	const uiScale = classicyActiveUiScale();
	const lay = (px: number) => px / uiScale;

	return (
		<div
			className={classNames(
				"classicyPopUpMenuWrapper",
				labelPositionClass(labelPosition),
			)}
		>
			{label && (
				// `open` reaches the label and the indicator too: System 7
				// inverts the pop-up's title and hides its triangle while the
				// menu is open (HIG p.87).
				<ClassicyControlLabel
					label={label}
					labelFor={id}
					labelSize={controlLabelSize}
					className={classicyStateClasses({ open })}
				></ClassicyControlLabel>
			)}
			<div
				{...appearance.attrs}
				ref={wrapperRef}
				className={classNames(
					"classicyPopUpMenu",
					sizeClass,
					appearance.className,
					extraClassName,
				)}
				style={
					appearance.style ? { ...appearance.style, ...extraStyle } : extraStyle
				}
			>
				{/* The visible custom button IS the control: it carries the `id`
				    so consumers/tests can target it, and reflects the disabled
				    state via the native `disabled` attribute, `aria-disabled` and
				    a disabled class. (No hidden native <select> mirror anymore.) */}
				<button
					ref={buttonRef}
					id={id}
					type="button"
					role="combobox"
					className={classNames(
						"classicyPopUpMenuButton",
						classicyStateClasses({ disabled }),
					)}
					disabled={disabled}
					aria-disabled={disabled}
					aria-label={label ?? currentLabel}
					aria-haspopup="listbox"
					aria-expanded={open}
					aria-controls={open ? listId : undefined}
					aria-activedescendant={
						open && highlight >= 0 ? optionId(highlight) : undefined
					}
					onClick={() => (open ? closeMenu() : openMenu())}
					onKeyDown={onButtonKeyDown}
				>
					{/* The selected option's icon, a part the base sheet hides and a
					    package may show (System 7's folder pop-up). */}
					{selectedOption?.icon && (
						<ClassicyIconImage
							className="classicyPopUpMenuValueIcon"
							src={selectedOption.icon}
							alt={""}
							aria-hidden={true}
						/>
					)}
					<span className="classicyPopUpMenuValue">{currentLabel}</span>
					<span
						ref={indicatorRef}
						className={classNames(
							"classicyPopUpMenuIndicator",
							classicyStateClasses({ open }),
						)}
						aria-hidden={true}
					/>
				</button>

				{open &&
					menuRect &&
					createPortal(
						<>
							<div
								ref={listRef}
								id={listId}
								role="listbox"
								aria-label={label ?? currentLabel}
								className={classNames(
									"classicyPopUpMenuList",
									placement?.above && "classicyPopUpMenuListAbove",
								)}
								onScroll={scrollArrows.onListScroll}
								style={{
									position: "fixed",
									// The list is a fixed portal inside the zoomed desktop
									// (#365): its measurements are in the scaled viewport's
									// space, but a fixed element's CSS lengths are multiplied
									// by the whole-interface scale again, so convert each to
									// layout px (÷ scale). A no-op at life size. On whole
									// pixels: the frame and shadow placed a fraction across
									// blend their one-pixel columns.
									left: `${lay(menuLeft ?? Math.round(menuRect.left))}px`,
									// The button's width, named for the sheet, which makes it
									// the list's least width (ClassicyPopUpMenu.scss): an
									// Appearance Package may take some of it off, as an inline
									// min-width would not let it.
									...({
										"--classicy-pop-up-menu-button-width": `${lay(menuRect.width)}px`,
									} as CSSProperties),
									zIndex: 5000,
									// Aligned placement gives an explicit top (the selected item
									// sits over the button). Otherwise anchor the edge the menu
									// grows away from: its top to the button's top when growing
									// down, its bottom to the button's bottom when growing up.
									...(menuPinTop !== null
										? { top: `${lay(menuPinTop)}px` }
										: placement?.top != null
											? { top: `${lay(Math.round(placement.top))}px` }
											: placement?.above
												? {
														bottom: `${lay(Math.round(window.innerHeight - menuRect.bottom))}px`,
													}
												: { top: `${lay(Math.round(menuRect.top))}px` }),
									...(placement && {
										maxHeight: `${lay(placement.maxHeight)}px`,
									}),
									...scrollArrows.listStyle,
								}}
							>
								{rows.map((row, rowIndex) => {
									if (row.kind === "header") {
										return (
											<div
												// biome-ignore lint/suspicious/noArrayIndexKey: rows derive 1:1 from the options prop; the index disambiguates duplicate group labels and rows never reorder independently
												key={`${id}-group-${row.label}-${rowIndex}`}
												role="presentation"
												className="classicyPopUpMenuGroupHeader"
											>
												{row.label}
											</div>
										);
									}
									const { option: o, flatIndex: index, grouped } = row;
									const isSelected = o.value === selectedItem;
									return (
										<Fragment key={id + o.value}>
											{o.dividerBefore && rowIndex > 0 && (
												// A listbox holds options only: the divider is drawn,
												// not announced.
												<ClassicySeparator decorative />
											)}
											<div
												id={optionId(index)}
												role="option"
												tabIndex={-1}
												aria-selected={isSelected}
												aria-disabled={o.disabled ? true : undefined}
												className={classNames(
													"classicyPopUpMenuListItem",
													grouped && "classicyPopUpMenuListItemGrouped",
													classicyStateClasses({
														disabled: o.disabled === true,
													}),
													index === highlight &&
														"classicyPopUpMenuListItemHighlight",
												)}
												// A dimmed item never highlights: the pointer over
												// it highlights nothing (HIG7 p.83).
												onMouseEnter={() =>
													setHighlight(o.disabled ? -1 : index)
												}
												onClick={() => commitIndex(index)}
												onKeyDown={(e) => {
													if (e.key === "Enter" || e.key === " ") {
														e.preventDefault();
														commitIndex(index);
													}
												}}
											>
												<span
													className={classNames(
														"classicyPopUpMenuCheck",
														classicyStateClasses({ checked: isSelected }),
													)}
													aria-hidden={true}
												/>
												{o.icon && (
													<ClassicyIconImage
														className="classicyPopUpMenuListItemIcon"
														src={o.icon}
														alt=""
													/>
												)}
												<span className="classicyPopUpMenuListItemLabel">
													{o.label}
												</span>
											</div>
										</Fragment>
									);
								})}
							</div>
							{scrollArrows.indicators}
						</>,
						document.getElementById("classicyDesktop") ?? document.body,
					)}
			</div>
		</div>
	);
};
