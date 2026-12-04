import {
	ClassicyControlLabel,
	type ClassicyControlLabelSize,
	type ClassicyLabelPosition,
	labelPositionClass,
} from "@/SystemFolder/SystemResources/ControlLabel/ClassicyControlLabel";
import "./ClassicyRadioInput.scss";
import classNames from "classnames";
import {
	type CSSProperties,
	type FC as FunctionalComponent,
	type MouseEvent,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import { useClassicyAppearance } from "@/Appearance/useClassicyAppearance";
import { withClassicyAppearanceInput } from "@/Appearance/useClassicyAppearanceInput.internal";
import { classicyStateClasses } from "@/Appearance/vocabulary/ClassicyVocabulary";
import { useClassicyAnalytics } from "@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics";
import { useClassicyPointerPress } from "@/SystemFolder/SystemResources/File/ClassicyPointerStreamLost.internal";

type ClassicyRadioInputProps = {
	/** Shared native `name` for every button in the group. */
	name: string;
	/** Optional group title shown beside the buttons (e.g. "Mouse Speed:"). */
	label?: string;
	/** Size of the group title. Defaults to `medium`. */
	labelSize?: ClassicyControlLabelSize;
	/** Where the group title sits relative to the buttons. Defaults to `above`. */
	labelPosition?: ClassicyLabelPosition;
	/**
	 * Button layout: `rows` lays the buttons out side by side in one row;
	 * `columns` stacks them in one vertical column. Defaults to `rows`.
	 */
	align?: "rows" | "columns";
	/**
	 * Disables the whole group: the title and every button are dimmed, and no
	 * button can be selected by mouse or keyboard. Combines with each entry's
	 * own `disabled`. Defaults to `false`.
	 */
	disabled?: boolean;
	/** Called with the `id` of the button the user turns on. */
	onClickFunc?: (id: string) => void;
	/**
	 * The buttons, in order. The last entry with `checked: true` starts on; if
	 * none is, the first button does. Passing a new array re-applies that rule.
	 */
	inputs: ClassicyRadioInputValueProps[];
	/** Extra class names, merged onto the outermost element (the label wrapper when there is a label) after the component's own. */
	className?: string;
	/** Inline style, merged onto the outermost element (the label wrapper when there is a label) after the component's own. */
	style?: CSSProperties;
};

type ClassicyRadioInputValueProps = {
	/** DOM id and value of this button; also what `onClickFunc` receives. */
	id: string;
	/** Starts this button on. */
	checked?: boolean;
	/** Draws the mixed-state dash (a selection spanning several values). */
	mixed?: boolean;
	/** Rings the button in the theme accent color while on or pressed. */
	isDefault?: boolean;
	/** Dims this button and its label and ignores clicks. */
	disabled?: boolean;
	/** Text label; clicking it selects the button. */
	label?: string;
	/**
	 * Controls drawn on this button's line, after its label (Server
	 * Options' "every [24] [hours]"): part of the item's row, not of its
	 * label, so a click on them does not select the button.
	 */
	trailing?: ReactNode;
	/**
	 * The button's access key (mnemonic), one character of `label`
	 * (`ClassicyControlLabel`'s `accessKey`; WIG Ch.4 "Access Keys" (p.27),
	 * Ch.8 "Navigation in Secondary Windows" (pp.148-149)): Alt and the key,
	 * in the window holding focus, focuses this button and turns it on, as
	 * a click does; the key alone does the same while focus is on a button,
	 * a check box or an option button. Its character is drawn as the
	 * `access-key` part, which a package underlines (Windows 98). Read only
	 * under the package's `layout.menu.accessKeys`; under `"auto"` (Windows
	 * 98) a label given none takes the first free character of its text,
	 * and `""` gives it none. Inert under Platinum and System 7.
	 */
	accessKey?: string;
};

// HIGOS8 Ch.2 "Radio Buttons" (p.24): a radio group always has exactly one
// button on. When no input is pre-marked, fall back to the first button so the
// group is never rendered with zero selection. Presentational only — selecting
// the fallback does not dispatch onClickFunc, matching the prior mount behavior.
const initialRadioCheck = (list: ClassicyRadioInputValueProps[]): string =>
	list.findLast((input) => input.checked === true)?.id ?? list[0]?.id ?? "";

/**
 * A Platinum radio-button group (HIGOS8 Ch.2 "Radio Buttons", p.24) — use it
 * instead of raw `<input type="radio">` elements. One component renders the
 * whole group from `inputs`, sharing one `name`, and keeps exactly one button
 * on, as the HIG requires: if no entry is `checked` the first one starts on.
 * Radio buttons choose a setting; they never start an action.
 *
 * Clicking a button or its label turns it on, plays the radio click sounds (the
 * appearance package's press/release hooks), reports to analytics and calls
 * `onClickFunc` with that entry's `id`. The selection is held internally and
 * re-derived from `inputs` whenever a new array is passed: keep `inputs` stable
 * (memoized) or rebuild it with the current `checked` flags, since a fresh
 * inline array on every parent render resets the user's choice. For
 * button-shaped radios (a palette or toolbar) use
 * `ClassicyBevelButton mode="radio"`.
 *
 * ```tsx
 * <ClassicyRadioInput
 *     name="speed"
 *     label="Mouse Speed"
 *     inputs={[
 *         { id: "slow", label: "Slow" },
 *         { id: "fast", label: "Fast", checked: true },
 *     ]}
 *     onClickFunc={setSpeed}
 * />
 * ```
 */
export const ClassicyRadioInput: FunctionalComponent<
	ClassicyRadioInputProps
> = ({
	name,
	label,
	labelSize = "medium",
	labelPosition = "above",
	align = "rows",
	disabled = false,
	onClickFunc,
	inputs,
	className,
	style,
}) => {
	const [check, setCheck] = useState<string>(() => initialRadioCheck(inputs));
	useEffect(() => {
		setCheck(initialRadioCheck(inputs));
	}, [inputs]);
	const groupRef = useRef<HTMLDivElement>(null);
	// The group carries no state class of its own: `checked` and `disabled`
	// live on each item's wrapper.
	const appearance = useClassicyAppearance("RadioInput", {}, groupRef);
	// A press on an item (its button or its label) ends in exactly one
	// `release`: over the item (its button or its label), let go elsewhere
	// (`canceled`, another item included), or, when its pointer stream is
	// lost (the window blurs, a pointercancel, the page is hidden), lost.
	const { watchPress, releasedOver } = useClassicyPointerPress();
	const pressItem = (itemId: string, pressed: HTMLElement) => {
		appearance.emit("press", { itemId });
		// The item's radio button and every label for it; a label's control is
		// its radio button.
		const input =
			pressed instanceof HTMLLabelElement ? pressed.control : pressed;
		const parts: Element[] =
			input instanceof HTMLInputElement
				? [input, ...(input.labels ?? [])]
				: [pressed];
		watchPress({
			isOver: (target) =>
				target instanceof Node && parts.some((part) => part.contains(target)),
			onRelease: (canceled) =>
				appearance.emit(
					"release",
					canceled
						? { itemId, input: "pointer", lost: false, canceled }
						: { itemId, lost: false, canceled },
				),
			onLost: () =>
				appearance.emit("release", {
					itemId,
					input: "pointer",
					lost: true,
					canceled: true,
				}),
		});
	};
	// A release over an item with no press of its own behind it (pressed
	// elsewhere); a press's own release was reported by `watchPress`.
	const releaseItem = (itemId: string, e: MouseEvent) => {
		if (releasedOver(e.nativeEvent)) return;
		appearance.emit("release", { itemId, lost: false, canceled: false });
	};

	const { track } = useClassicyAnalytics();
	const analyticsArgs = { name, label, disabled, inputs };

	const handleOnChange = (id: string) => {
		if (id !== check)
			appearance.emit("change", withClassicyAppearanceInput({ itemId: id }));
		setCheck(id);
		track("selected", {
			type: "ClassicyRadioInput",
			itemId: id,
			...analyticsArgs,
		});
		if (onClickFunc) {
			onClickFunc(id);
		}
	};

	// The group is a radiogroup named by its title (#310); a <label for> can't
	// name a group, and no element has the group's name as its id.
	const titleId = label ? `${name}_label` : undefined;
	const groupStyle = label ? undefined : style;
	const group = (
		<div
			{...appearance.attrs}
			ref={groupRef}
			role="radiogroup"
			aria-labelledby={titleId}
			aria-disabled={disabled || undefined}
			className={classNames(
				"classicyRadioInputGroup",
				appearance.className,
				align === "columns" ? "classicyRadioInputGroupColumns" : "",
				label ? "" : className,
			)}
			style={
				appearance.style ? { ...appearance.style, ...groupStyle } : groupStyle
			}
		>
			{inputs?.map((item) => {
				const itemDisabled = disabled || item.disabled === true;
				return (
					<div key={name + item.id} className={"classicyRadioInputMargin"}>
						<div
							className={classNames(
								"classicyRadioInputWrapper",
								classicyStateClasses({
									checked: check === item.id,
									disabled: itemDisabled,
								}),
							)}
						>
							<input
								id={item.id}
								name={name}
								disabled={itemDisabled}
								className={classNames(
									"classicyRadioInput",
									classicyStateClasses({
										default: item.isDefault,
										mixed: item.mixed,
									}),
								)}
								type={"radio"}
								value={item.id}
								// Controlled from `check` so the native checked state matches
								// the visual ring (and the group always has exactly one on).
								checked={check === item.id}
								tabIndex={0}
								onChange={() => !itemDisabled && handleOnChange(item.id)}
								onMouseDown={(e) => {
									if (itemDisabled) return;
									pressItem(item.id, e.currentTarget);
									track("click", {
										type: "ClassicyRadioInput",
										itemId: item.id,
										...analyticsArgs,
									});
								}}
								onMouseUp={(e) => {
									if (itemDisabled) return;
									releaseItem(item.id, e);
								}}
							/>
						</div>
						<ClassicyControlLabel
							labelFor={item.id}
							disabled={itemDisabled}
							label={item.label}
							accessKey={item.accessKey}
							onMouseDown={(e) => {
								if (itemDisabled) return;
								pressItem(item.id, e.currentTarget as HTMLElement);
								track("click", {
									type: "ClassicyRadioInput",
									itemId: item.id,
									...analyticsArgs,
								});
							}}
							onMouseUp={(e) => {
								if (itemDisabled) return;
								releaseItem(item.id, e);
							}}
						/>
						{item.trailing !== undefined && (
							<span className={"classicyRadioInputTrailing"}>
								{item.trailing}
							</span>
						)}
					</div>
				);
			})}
		</div>
	);

	if (!label) return group;

	return (
		<div
			className={classNames(labelPositionClass(labelPosition), className)}
			style={style}
		>
			<ClassicyControlLabel
				id={titleId}
				disabled={disabled}
				labelSize={labelSize}
				label={label}
			/>
			{group}
		</div>
	);
};
