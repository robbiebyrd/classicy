import "@/SystemFolder/SystemResources/Input/ClassicyInput.scss";
import "@/SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenu.scss";
import "./ClassicyComboBox.scss";
import classNames from "classnames";
import {
	type ChangeEvent,
	type CSSProperties,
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
import { useClassicyTextFieldContextMenu } from "@/SystemFolder/SystemResources/App/ClassicyTextFieldMenu.internal";
import {
	ClassicyControlLabel,
	type ClassicyControlLabelSize,
	type ClassicyLabelPosition,
	labelPositionClass,
} from "@/SystemFolder/SystemResources/ControlLabel/ClassicyControlLabel";
import { classicyActiveUiScale } from "@/SystemFolder/SystemResources/Desktop/ClassicyUiScale";
import { ClassicyIconImage } from "@/SystemFolder/SystemResources/Icon/ClassicyIconImage.internal";
import {
	classicyMenuBounds,
	classicyMenuListLeft,
	classicyMenuListPinTop,
} from "@/SystemFolder/SystemResources/Menu/ClassicyMenuPlacement.internal";
import { useClassicyMenuScrollArrows } from "@/SystemFolder/SystemResources/Menu/useClassicyMenuScrollArrows.internal";
import {
	type ClassicyPopUpMenuEntry,
	type ClassicyPopUpMenuOption,
	isClassicyPopUpMenuOptionGroup,
	normalizeClassicyPopUpMenuEntries,
} from "@/SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenu";
import {
	type ClassicyPopUpMenuPlacementResult,
	classicyPopUpMenuPlacement,
} from "@/SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenuPlacement";

/**
 * How typing narrows the suggestions: by label prefix, by label substring, or
 * (`false`) not at all. Matching is case-insensitive.
 */
export type ClassicyComboBoxFilter = "startsWith" | "contains" | false;

type ClassicyComboBoxProps = {
	/** Id (and `name`) of the text `<input>`; links the label to it. */
	id: string;
	/** Flat options and/or `{ groupLabel, options }` groups, like ClassicyPopUpMenu. */
	options: ClassicyPopUpMenuEntry[];
	/** Initial text. The field resets to it whenever it changes. */
	prefillValue?: string;
	/** Native placeholder text shown while the field is empty. */
	placeholder?: string;
	/** Visible label text; also the suggestion list's accessible name. */
	label?: string;
	/** Where the label sits relative to the field. Defaults to `"above"`. */
	labelPosition?: ClassicyLabelPosition;
	/** Label text size. */
	labelSize?: ClassicyControlLabelSize;
	/**
	 * How typing narrows the suggestions. `false` never filters. Defaults to
	 * `"startsWith"`.
	 */
	filter?: ClassicyComboBoxFilter;
	/**
	 * When false, dismissing the combo with text that matches no option
	 * reverts to the last committed selection — the field can only ever hold
	 * an option label. Defaults to `true`.
	 */
	freeText?: boolean;
	/** Disables the field and its arrow (and dims the label). Defaults to `false`. */
	disabled?: boolean;
	/** Fired for every text change (typing or committing a suggestion). */
	onChangeFunc?: (text: string) => void;
	/** Fired when a suggestion is committed (click or Enter). */
	onSelectFunc?: (value: string, option: ClassicyPopUpMenuOption) => void;
	/**
	 * Keep the suggestions out of analytics: the `selected` event still
	 * fires, without the suggestion committed (Windows 98's Find names the
	 * user's searches and folders), as ClassicyPopUpMenu's and ClassicyInput's
	 * `analyticsPrivate` do. Defaults to `false`.
	 */
	analyticsPrivate?: boolean;
	/** Extra class names, merged onto the root element after the component's own. */
	className?: string;
	/** Inline style, merged onto the root element after the component's own. */
	style?: CSSProperties;
};

/**
 * The `<datalist>`/combobox equivalent: the Platinum "combination box" — an
 * editable field with a pop-up arrow whose suggestion menu filters as you
 * type. Focus stays in the input (ARIA combobox pattern with
 * `aria-activedescendant`); the suggestion list reuses the PopUpMenu's menu
 * styling and placement so both drop-downs look and flip identically.
 *
 * Typing opens the filtered list; the arrow button shows the full list
 * regardless of the text (it is a pointer affordance, not a tab stop). Down/Up
 * move the highlight, Enter commits it, Escape or Tab dismiss. Unlike the
 * pop-up menu, the list hangs below the field (or sits fully above it when
 * there is no room) instead of aligning a selection over it, and it is
 * dismissed by an outside click, an ancestor scroll or a window resize. Set
 * `freeText={false}` when the field must hold one of the option labels.
 * Under a package whose layout says `textField.contextMenu: "edit"`
 * (Windows) a right-click on the field shows its own Edit menu (Undo, Cut,
 * Copy, Paste, Delete, Select All).
 *
 * ```tsx
 * <ClassicyComboBox id="city" label="City:" options={cities}
 *     onSelectFunc={(value) => setCity(value)} />
 * ```
 */
export const ClassicyComboBox: FunctionalComponent<ClassicyComboBoxProps> = ({
	id,
	options,
	prefillValue,
	placeholder,
	label,
	labelPosition = "above",
	labelSize,
	filter = "startsWith",
	freeText = true,
	disabled = false,
	onChangeFunc,
	onSelectFunc,
	analyticsPrivate = false,
	className,
	style,
}) => {
	const [text, setText] = useState(prefillValue ?? "");
	useEffect(() => {
		setText(prefillValue ?? "");
	}, [prefillValue]);

	const [open, setOpen] = useState(false);
	const [highlight, setHighlight] = useState(-1);
	// The arrow button surfaces the FULL list regardless of the current text;
	// the first keystroke afterwards switches back to filtering.
	const [bypassFilter, setBypassFilter] = useState(false);
	const [menuRect, setMenuRect] = useState<DOMRect | null>(null);
	const [placement, setPlacement] =
		useState<ClassicyPopUpMenuPlacementResult | null>(null);
	// Across, once measured: under the field's left side, or where that would
	// pass the desktop's right edge, its right side under the field's right
	// side, pinned inside the desktop (ClassicyMenuPlacement).
	const [listLeft, setListLeft] = useState<number | null>(null);
	// Down, when its 64 px floor still passes the bounds (a very short
	// desktop): the top that pins it inside, measured once it is placed.
	const [listPinTop, setListPinTop] = useState<number | null>(null);

	const anchorRef = useRef<HTMLDivElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);
	const textMenu = useClassicyTextFieldContextMenu();
	const listRef = useRef<HTMLDivElement>(null);
	// A long suggestion list scrolls by its indicators, as the pop-up menu's
	// does (HIG7 p.78), never by a scroll bar.
	const scrollArrows = useClassicyMenuScrollArrows(listRef, {
		rowSelector: '[role="option"]',
		// Over the list (5000) in the portal they share.
		zIndex: 5001,
	});
	const resetScrollArrows = scrollArrows.reset;
	const measureScrollArrows = scrollArrows.measure;
	const scrollArrowsContain = scrollArrows.contains;
	// The last committed suggestion — what a freeText=false combo reverts to.
	const committedLabel = useRef<string | undefined>(prefillValue);
	const committedValue = useRef<string | undefined>(undefined);
	const reactId = useId();
	const listId = `${reactId}-list`;
	const optionId = (index: number) => `${reactId}-opt-${index}`;
	// The root's states: `disabled`, and `open` while the list is shown (the
	// input says so too, `aria-expanded`), so a package keys the pressed
	// drop-down button on the root, not on `:has()`.
	const appearance = useClassicyAppearance(
		"ComboBox",
		{ disabled, open },
		anchorRef,
	);
	const emitAppearance = appearance.emit;
	// `close` follows the list going away, whichever path dismissed it, and
	// so comes after the `change` a commit emits.
	const wasOpenRef = useRef(open);
	useEffect(() => {
		if (wasOpenRef.current === open) return;
		wasOpenRef.current = open;
		if (!open) emitAppearance("close", withClassicyAppearanceInput());
	}, [open, emitAppearance]);

	const { track } = useClassicyAnalytics();

	// Filter group-aware: a group survives with only its matching members; an
	// emptied group disappears, header included.
	const filteredEntries = useMemo(() => {
		if (bypassFilter || filter === false || text === "") return options;
		const t = text.toLowerCase();
		const matches = (o: ClassicyPopUpMenuOption) =>
			filter === "contains"
				? o.label.toLowerCase().includes(t)
				: o.label.toLowerCase().startsWith(t);
		const out: ClassicyPopUpMenuEntry[] = [];
		for (const entry of options) {
			if (isClassicyPopUpMenuOptionGroup(entry)) {
				const kept = entry.options.filter(matches);
				if (kept.length > 0) {
					out.push({ groupLabel: entry.groupLabel, options: kept });
				}
			} else if (matches(entry)) {
				out.push(entry);
			}
		}
		return out;
	}, [options, text, filter, bypassFilter]);

	const { rows, flatOptions: filtered } = useMemo(
		() => normalizeClassicyPopUpMenuEntries(filteredEntries),
		[filteredEntries],
	);

	// Every option regardless of the filter — for settling text and locating
	// the committed value when the arrow button opens the full list.
	const allOptions = useMemo(
		() => normalizeClassicyPopUpMenuEntries(options).flatOptions,
		[options],
	);

	// The stored highlight can outlive a shrinking filter result; clamp at
	// render time so it always points at a real suggestion.
	const effectiveHighlight = Math.min(highlight, filtered.length - 1);

	const closeList = useCallback(() => {
		setOpen(false);
		setHighlight(-1);
		setBypassFilter(false);
		setMenuRect(null);
		setPlacement(null);
		setListLeft(null);
		setListPinTop(null);
		resetScrollArrows();
	}, [resetScrollArrows]);

	const openList = useCallback(
		(bypass: boolean) => {
			if (disabled) return;
			setBypassFilter(bypass);
			if (anchorRef.current) {
				setMenuRect(anchorRef.current.getBoundingClientRect());
			}
			setOpen(true);
			emitAppearance("open", withClassicyAppearanceInput());
			inputRef.current?.focus();
		},
		[disabled, emitAppearance],
	);

	const commitOption = useCallback(
		(option: ClassicyPopUpMenuOption) => {
			setText(option.label);
			committedLabel.current = option.label;
			committedValue.current = option.value;
			closeList();
			emitAppearance(
				"change",
				withClassicyAppearanceInput({ value: option.value }),
			);
			inputRef.current?.focus();
			track(
				"selected",
				analyticsPrivate
					? { type: "ClassicyComboBox", id, label }
					: { type: "ClassicyComboBox", itemId: option.value, id, label },
			);
			onChangeFunc?.(option.label);
			onSelectFunc?.(option.value, option);
		},
		[
			closeList,
			emitAppearance,
			track,
			analyticsPrivate,
			id,
			label,
			onChangeFunc,
			onSelectFunc,
		],
	);

	// freeText=false: a dismissed combo may only hold an option label.
	const settleText = useCallback(() => {
		if (freeText) return;
		const match = allOptions.find(
			(o) => o.label.toLowerCase() === text.toLowerCase(),
		);
		if (match) {
			setText(match.label);
			committedLabel.current = match.label;
			committedValue.current = match.value;
		} else {
			setText(committedLabel.current ?? "");
		}
	}, [freeText, allOptions, text]);

	const dismiss = useCallback(() => {
		closeList();
		settleText();
	}, [closeList, settleText]);

	// Close on outside pointer-down (same behavior as ClassicyPopUpMenu).
	useEffect(() => {
		if (!open) return;
		const onPointerDown = (e: globalThis.MouseEvent) => {
			const target = e.target as Node;
			if (
				!anchorRef.current?.contains(target) &&
				!listRef.current?.contains(target) &&
				!scrollArrowsContain(target)
			) {
				dismiss();
			}
		};
		document.addEventListener("mousedown", onPointerDown);
		return () => document.removeEventListener("mousedown", onPointerDown);
	}, [open, dismiss, scrollArrowsContain]);

	// A fixed-position portal can't follow its anchor; dismiss on ancestor
	// scroll or resize, but not when the list scrolls its own overflow.
	useEffect(() => {
		if (!open) return;
		const onScroll = (e: Event) => {
			const target = e.target;
			if (target instanceof Node && listRef.current?.contains(target)) return;
			dismiss();
		};
		const onResize = () => dismiss();
		window.addEventListener("scroll", onScroll, true);
		window.addEventListener("resize", onResize);
		return () => {
			window.removeEventListener("scroll", onScroll, true);
			window.removeEventListener("resize", onResize);
		};
	}, [open, dismiss]);

	// Measure and pick the growth direction — same pass as ClassicyPopUpMenu.
	useLayoutEffect(() => {
		if (!open || !menuRect) return;
		const el = listRef.current;
		if (!el) return;
		// Down, between the top and bottom of what shows of the desktop, as
		// the pop-up menu's: the field's place from the bounds' top (the
		// policy's 4 px margin holds the list's padding and shadow). The list
		// hangs clear of the field (the pop-up's overlaps its button), so its
		// room below is measured from the field's bottom and its room above
		// from its top: the policy measures down from `top` and up from
		// `bottom`.
		const bounds = classicyMenuBounds(anchorRef.current);
		setListPinTop(null);
		setPlacement(
			classicyPopUpMenuPlacement(
				{
					top: menuRect.bottom - bounds.top,
					bottom: menuRect.top - bounds.top,
				},
				el.scrollHeight,
				bounds.bottom - bounds.top,
				null,
				// The theme's cap, read from the input (the list may be portaled
				// out of its themed ancestor) once per opening.
				readClassicyThemeVar(
					"--menu-pop-up-max-height",
					undefined,
					inputRef.current,
				),
			),
		);
	}, [open, menuRect]);

	// Placed, a list whose 64 px floor still passes the bounds (no room for
	// it above or below the field in a very short desktop) is pinned inside,
	// its top winning.
	useLayoutEffect(() => {
		if (!open || !placement || listPinTop !== null) return;
		const el = listRef.current;
		if (!el) return;
		const pinned = classicyMenuListPinTop(
			el,
			classicyMenuBounds(anchorRef.current),
		);
		if (pinned !== null) setListPinTop(pinned);
	}, [open, placement, listPinTop]);

	// Across, measured as it opens and as typing filters its suggestions,
	// which change its width.
	// biome-ignore lint/correctness/useExhaustiveDependencies: filteredEntries is a trigger, not read: the rows it renders change the list's width
	useLayoutEffect(() => {
		if (!open || !menuRect || !listRef.current) return;
		setListLeft(
			classicyMenuListLeft(
				listRef.current,
				menuRect,
				classicyMenuBounds(anchorRef.current),
			),
		);
	}, [open, menuRect, filteredEntries]);

	// The indicators follow the list as it is placed (down, and across:
	// typing that changes its width moves it, a commit after its rows) and
	// as typing filters its suggestions; its scrolling reads only the
	// extents.
	// biome-ignore lint/correctness/useExhaustiveDependencies: filteredEntries, listLeft and listPinTop are triggers, not read: the rows they render and the place across and down change the list's box
	useLayoutEffect(() => {
		if (open && placement) measureScrollArrows();
	}, [
		open,
		placement,
		filteredEntries,
		listLeft,
		listPinTop,
		measureScrollArrows,
	]);

	useLayoutEffect(() => {
		if (!open || effectiveHighlight < 0) return;
		const active = document.getElementById(optionId(effectiveHighlight));
		active?.scrollIntoView?.({ block: "nearest" });
	});

	const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
		const value = e.target.value;
		setText(value);
		setBypassFilter(false);
		setHighlight(0);
		onChangeFunc?.(value);
		if (!open) openList(false);
	};

	const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
		if (disabled) return;
		switch (e.key) {
			case "ArrowDown":
				e.preventDefault();
				if (!open) {
					openList(false);
					setHighlight(0);
				} else {
					setHighlight((h) => Math.min(filtered.length - 1, h + 1));
				}
				break;
			case "ArrowUp":
				e.preventDefault();
				if (open) setHighlight((h) => Math.max(0, h - 1));
				break;
			case "Enter":
				if (open && effectiveHighlight >= 0 && filtered[effectiveHighlight]) {
					e.preventDefault();
					commitOption(filtered[effectiveHighlight]);
				} else if (open) {
					dismiss();
				}
				break;
			case "Escape":
				if (open) {
					e.preventDefault();
					dismiss();
				}
				break;
			case "Tab":
				if (open) dismiss();
				break;
		}
	};

	// The fixed suggestion list portals into the zoomed desktop (#365); convert
	// its viewport-measured placement to layout px. A no-op at life size.
	const uiScale = classicyActiveUiScale();
	const lay = (px: number) => px / uiScale;

	return (
		<div
			className={classNames(
				"classicyComboBoxWrapper",
				labelPositionClass(labelPosition),
				className,
			)}
			style={style}
		>
			{label && (
				<ClassicyControlLabel
					label={label}
					labelFor={id}
					labelSize={labelSize}
					disabled={disabled}
				/>
			)}
			<div
				{...appearance.attrs}
				ref={anchorRef}
				className={classNames("classicyComboBox", appearance.className)}
				style={appearance.style}
			>
				<input
					ref={inputRef}
					id={id}
					name={id}
					type="text"
					role="combobox"
					aria-autocomplete="list"
					aria-expanded={open}
					aria-controls={open ? listId : undefined}
					aria-activedescendant={
						open && effectiveHighlight >= 0
							? optionId(effectiveHighlight)
							: undefined
					}
					className="classicyInput classicyComboBoxInput"
					value={text}
					placeholder={placeholder}
					disabled={disabled}
					onChange={handleChange}
					onKeyDown={handleKeyDown}
					onMouseDown={textMenu?.onMouseDown}
					onContextMenu={textMenu?.onContextMenu}
				/>
				<button
					type="button"
					// Not a second tab stop: the input is the control, the arrow is
					// a pointer affordance (matches the native combo box).
					tabIndex={-1}
					aria-label="Show options"
					disabled={disabled}
					className="classicyPopUpMenuIndicator classicyComboBoxIndicator"
					onMouseDown={(e) => e.preventDefault()}
					onClick={() => {
						if (open) {
							dismiss();
							return;
						}
						openList(true);
						const index = allOptions.findIndex(
							(o) => o.value === committedValue.current,
						);
						setHighlight(index >= 0 ? index : 0);
					}}
				/>
			</div>

			{open &&
				menuRect &&
				createPortal(
					<>
						<div
							ref={listRef}
							id={listId}
							role="listbox"
							aria-label={label ?? placeholder ?? id}
							className={classNames(
								"classicyPopUpMenuList",
								placement?.above && "classicyPopUpMenuListAbove",
							)}
							onScroll={scrollArrows.onListScroll}
							style={{
								position: "fixed",
								// A fixed portal inside the zoomed desktop (#365): its
								// placement is measured in the scaled viewport's space, but
								// a fixed element's CSS lengths are scaled again, so convert
								// each to layout px (÷ scale). A no-op at life size.
								left: `${lay(listLeft ?? menuRect.left)}px`,
								minWidth: `${lay(menuRect.width)}px`,
								zIndex: 5000,
								// Unlike the pop-up menu (which overlays its button), the
								// suggestion list hangs below the field — or sits fully
								// above it when there is no room below.
								...(listPinTop !== null
									? { top: `${lay(listPinTop)}px` }
									: placement?.above
										? { bottom: `${lay(window.innerHeight - menuRect.top)}px` }
										: { top: `${lay(menuRect.bottom)}px` }),
								...(placement && {
									maxHeight: `${lay(placement.maxHeight)}px`,
								}),
								...scrollArrows.listStyle,
							}}
						>
							{filtered.length === 0 && (
								<div
									role="presentation"
									className="classicyComboBoxNoMatches classicyPopUpMenuListItem"
								>
									No matches
								</div>
							)}
							{rows.map((row, rowIndex) => {
								if (row.kind === "header") {
									return (
										<div
											// biome-ignore lint/suspicious/noArrayIndexKey: rows derive 1:1 from the filtered options; the index disambiguates duplicate group labels and rows never reorder independently
											key={`${id}-group-${row.label}-${rowIndex}`}
											role="presentation"
											className="classicyPopUpMenuGroupHeader"
										>
											{row.label}
										</div>
									);
								}
								const { option: o, flatIndex: index, grouped } = row;
								const isSelected = o.value === committedValue.current;
								return (
									<div
										key={id + o.value}
										id={optionId(index)}
										role="option"
										tabIndex={-1}
										aria-selected={isSelected}
										className={classNames(
											"classicyPopUpMenuListItem",
											grouped && "classicyPopUpMenuListItemGrouped",
											index === effectiveHighlight &&
												"classicyPopUpMenuListItemHighlight",
										)}
										onMouseEnter={() => setHighlight(index)}
										// Commit on mousedown-driven click; preventDefault on
										// mousedown keeps focus in the input meanwhile.
										onMouseDown={(e) => e.preventDefault()}
										onClick={() => commitOption(o)}
										onKeyDown={(e) => {
											if (e.key === "Enter" || e.key === " ") {
												e.preventDefault();
												commitOption(o);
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
								);
							})}
						</div>
						{scrollArrows.indicators}
					</>,
					document.getElementById("classicyDesktop") ?? document.body,
				)}
		</div>
	);
};
