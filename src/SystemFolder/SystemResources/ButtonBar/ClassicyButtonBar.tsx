import "./ClassicyButtonBar.scss";
import classNames from "classnames";
import {
	type CSSProperties,
	type KeyboardEvent,
	type ReactNode,
	useLayoutEffect,
	useRef,
} from "react";
import {
	ClassicyBevelButton,
	type ClassicyBevelWidth,
} from "@/SystemFolder/SystemResources/BevelButton/ClassicyBevelButton";

/** One choice in a `ClassicyButtonBar`. */
export type ClassicyButtonBarOption<V extends string = string> = {
	/** The value the bar reports when this choice is made. */
	value: V;
	/** The button's label. Omit for an icon-only button (then pass `iconAlt`). */
	label?: ReactNode;
	/** An icon drawn on the button. */
	icon?: string;
	/** The icon's accessible name; required for an icon-only button. */
	iconAlt?: string;
	/** This choice alone cannot be made. */
	disabled?: boolean;
};

export type ClassicyButtonBarProps<V extends string = string> = {
	/** The choices, in order. */
	options: readonly ClassicyButtonBarOption<V>[];
	/** The chosen value. `undefined` (or a value no option has) chooses none. */
	value?: V;
	/** Called with the newly chosen value, only when the choice changes. */
	onChangeFunc?: (value: V) => void;
	/** The group's accessible name (`aria-label`). */
	label?: string;
	/** Dims every button and refuses every choice. */
	disabled?: boolean;
	/** Bevel width of every button (`ClassicyBevelButton`'s `bevelWidth`). */
	bevelWidth?: ClassicyBevelWidth;
	/** Extra class names, merged onto the root element after the component's own. */
	className?: string;
	/** Inline style, merged onto the root element after the component's own. */
	style?: CSSProperties;
};

/** The buttons the keyboard can reach: the bar's radios that are enabled. */
const BUTTON_SELECTOR = '[role="radio"]';

/**
 * A row of bevel buttons of which exactly one is pressed: a radio group drawn
 * as buttons, as the Browser's Settings window chooses its protocol. Each
 * button is a `ClassicyBevelButton` in `mode="radio"`, drawn by the active
 * Appearance Package (pushed in while chosen).
 *
 * The bar is controlled: it shows `value` as chosen and reports a click (or
 * an arrow key) through `onChangeFunc`; the caller stores the value.
 *
 * Keyboard (the ARIA radio group pattern): the bar is one Tab stop, the
 * chosen button (else the first enabled one); Right and Down choose the next
 * enabled choice, Left and Up the previous, wrapping, and Home and End the
 * first and last, each moving the focus with the choice.
 *
 * ```tsx
 * <ClassicyButtonBar
 *     label="Protocol"
 *     options={[{ value: "http:", label: "HTTP" }, { value: "https:", label: "HTTPS" }]}
 *     value={protocol}
 *     onChangeFunc={setProtocol}
 * />
 * ```
 */
export const ClassicyButtonBar = <V extends string = string>({
	options,
	value,
	onChangeFunc,
	label,
	disabled = false,
	bevelWidth,
	className,
	style,
}: ClassicyButtonBarProps<V>) => {
	const rootRef = useRef<HTMLDivElement>(null);

	const enabledIndexes = options
		.map((opt, i) => (disabled || opt.disabled ? -1 : i))
		.filter((i) => i >= 0);
	const chosenIndex = options.findIndex((opt) => opt.value === value);
	// The one Tab stop: the chosen button while it can be reached, else the
	// first enabled one.
	const stopIndex = enabledIndexes.includes(chosenIndex)
		? chosenIndex
		: (enabledIndexes[0] ?? -1);

	// The roving tabindex, set on the DOM: `ClassicyBevelButton` renders
	// `tabIndex={0}` and React leaves the attribute alone while that prop is
	// unchanged (as `ClassicyButtonToolbar` does).
	useLayoutEffect(() => {
		const buttons =
			rootRef.current?.querySelectorAll<HTMLButtonElement>(BUTTON_SELECTOR);
		buttons?.forEach((button, i) => {
			button.tabIndex = i === stopIndex ? 0 : -1;
		});
	});

	const choose = (index: number) => {
		const opt = options[index];
		if (!opt || disabled || opt.disabled) return;
		if (opt.value !== value) onChangeFunc?.(opt.value);
	};

	const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
		if (enabledIndexes.length === 0) return;
		const at = enabledIndexes.indexOf(
			enabledIndexes.includes(chosenIndex) ? chosenIndex : stopIndex,
		);
		const n = enabledIndexes.length;
		let next: number;
		switch (e.key) {
			case "ArrowRight":
			case "ArrowDown":
				next = enabledIndexes[(at + 1) % n];
				break;
			case "ArrowLeft":
			case "ArrowUp":
				next = enabledIndexes[(at - 1 + n) % n];
				break;
			case "Home":
				next = enabledIndexes[0];
				break;
			case "End":
				next = enabledIndexes[n - 1];
				break;
			default:
				return;
		}
		e.preventDefault();
		choose(next);
		rootRef.current
			?.querySelectorAll<HTMLButtonElement>(BUTTON_SELECTOR)
			[next]?.focus();
	};

	return (
		<div
			ref={rootRef}
			className={classNames("classicyButtonBar", className)}
			style={style}
			role="radiogroup"
			aria-label={label}
			aria-disabled={disabled || undefined}
			onKeyDown={onKeyDown}
		>
			{options.map((opt, i) => (
				<ClassicyBevelButton
					key={opt.value}
					mode="radio"
					on={i === chosenIndex}
					disabled={disabled || opt.disabled}
					icon={opt.icon}
					iconAlt={opt.iconAlt}
					bevelWidth={bevelWidth}
					onChangeFunc={() => choose(i)}
				>
					{opt.label}
				</ClassicyBevelButton>
			))}
		</div>
	);
};
