import {
	ClassicyControlLabel,
	type ClassicyControlLabelSize,
	type ClassicyLabelPosition,
	labelPositionClass,
} from "@/SystemFolder/SystemResources/ControlLabel/ClassicyControlLabel";
import "./ClassicySpinner.scss";
import classNames from "classnames";
import {
	type ChangeEvent,
	type ChangeEventHandler,
	type CSSProperties,
	type ForwardedRef,
	type FC as FunctionalComponent,
	forwardRef,
	type KeyboardEventHandler,
	useEffect,
	useRef,
	useState,
} from "react";
import { useClassicyAnalytics } from "@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics";
import { useClassicyTextFieldContextMenu } from "@/SystemFolder/SystemResources/App/ClassicyTextFieldMenu.internal";
import { ClassicyLittleArrows } from "@/SystemFolder/SystemResources/LittleArrows/ClassicyLittleArrows";

const REPEAT_INTERVAL_MS = 100;
const STEP_ESCALATION_MS = 3000;

interface ClassicySpinnerProps {
	/** Id (and `name`) of the native number `<input>`; links the label to it. */
	id: string;
	/**
	 * Called on every change of the value: a little-arrow or arrow-key step,
	 * a typed value within `minValue`…`maxValue` as it is typed, and a typed
	 * value committed (the field losing focus, or Enter). Steps and commits
	 * send a minimal `{ target: { value } }` event carrying the value as a
	 * string; a typed value in range passes the native event. Text that is
	 * not yet a value in range (`"2"` on the way to `"24"` with a minimum of
	 * 8, or an emptied field) is not reported: it is clamped when committed,
	 * and an emptied or non-numeric field takes back its last value.
	 */
	onChangeFunc?: ChangeEventHandler<HTMLInputElement>;
	/** Called when Enter is pressed in the field. */
	onEnterFunc?: () => void;
	/** Visible label text. Omit for no label. */
	labelTitle?: string;
	/** Label text size. Defaults to `"medium"`. */
	labelSize?: ClassicyControlLabelSize;
	/** Where the label sits relative to the field. Defaults to `"above"`. */
	labelPosition?: ClassicyLabelPosition;
	/**
	 * @deprecated Has no effect: the field always holds a number
	 * (`prefillValue`, else `minValue`), so a placeholder never shows. Removed
	 * in the next major version.
	 */
	placeholder?: number;
	/** Initial value, clamped to the range; the field resets to it whenever it changes. */
	prefillValue?: number;
	/** Lowest allowed value. Defaults to `0`. */
	minValue?: number;
	/** Highest allowed value. Unbounded when omitted. */
	maxValue?: number;
	/**
	 * Cycle past the ends instead of stopping at them: a step up from
	 * `maxValue` lands on `minValue` and a step down from `minValue` on
	 * `maxValue`, a larger step wrapping by the range (the up-down control's
	 * UDS_WRAP; WIG Ch.7 "Spin Boxes", p.128: spin boxes "typically wrap").
	 * Steps alone (the little arrows and the arrow keys): a typed value is
	 * clamped as before. Needs `maxValue`; without it the top is unbounded
	 * and the bottom clamps. Defaults to `false`.
	 */
	wrap?: boolean;
	/** Disables the field and its little arrows (and dims the label). Defaults to `false`. */
	disabled?: boolean;
	/** Dims the label independently of the field. Defaults to `disabled`. */
	labelDisabled?: boolean;
	/**
	 * @deprecated Has no effect: Mac OS 8 text fields have no default state. Still adds the `classicySpinnerDefault` class
	 * for any host styling that targets it; removed in the next major version.
	 */
	isDefault?: boolean;
	/** Field fill color (any CSS color). Defaults to the theme's white. */
	backgroundColor?: string;
	/** Forwarded to the native `<input>`. */
	ref?: ForwardedRef<HTMLInputElement>;
	/** Extra class names, merged onto the root element after the component's own. */
	className?: string;
	/** Inline style, merged onto the root element after the component's own. */
	style?: CSSProperties;
}

/**
 * The `<input type="number">` equivalent: an edit text field paired with
 * Platinum little arrows (HIGOS8 Ch.2 "Little Arrows", p.35). Every value —
 * typed or stepped — is clamped to `minValue`…`maxValue`, a typed one when it
 * is committed (the field losing focus, Enter, or a step), so the user can
 * clear the field and type a new value; the field is sized to fit the longer
 * bound.
 *
 * Clicking an arrow steps by 1; holding it auto-repeats, and the step grows
 * tenfold for every 3 seconds the arrow stays held (1, 10, 100…) so large
 * ranges are quick to cross. With the field focused, Up and Down Arrow step
 * by 1 too (the key's own repeat covering a held key), through the same
 * clamp, or `wrap`, as the arrows. The field keeps its own value and resets to
 * `prefillValue` when that prop changes; typed changes are reported to
 * analytics as `selected` events. For a stepper without the field, use
 * `ClassicyLittleArrows` directly. Under a package whose layout says
 * `textField.contextMenu: "edit"` (Windows) a right-click on the field shows
 * its own Edit menu (Undo, Cut, Copy, Paste, Delete, Select All).
 */
export const ClassicySpinner: FunctionalComponent<ClassicySpinnerProps> =
	forwardRef<HTMLInputElement, ClassicySpinnerProps>(function ClassicySpinner(
		{
			id,
			labelTitle,
			labelSize = "medium",
			labelPosition = "above",
			placeholder,
			prefillValue,
			minValue = 0,
			maxValue = undefined,
			wrap = false,
			disabled = false,
			labelDisabled,
			isDefault,
			backgroundColor,
			onChangeFunc,
			onEnterFunc,
			className,
			style,
		},
		ref,
	) {
		const { track } = useClassicyAnalytics();
		// The arrows need the field to hand focus to, and the consumer may want
		// the same element, so one callback ref feeds both.
		const inputRef = useRef<HTMLInputElement | null>(null);
		const textMenu = useClassicyTextFieldContextMenu();
		const setInputRef = (el: HTMLInputElement | null) => {
			inputRef.current = el;
			if (typeof ref === "function") ref(el);
			else if (ref) ref.current = el;
		};
		const analyticsArgs = {
			id,
			labelTitle,
			placeholder,
			prefillValue,
			disabled,
			isDefault,
		};

		// Keep these in refs so the interval callback always sees current values
		const minValueRef = useRef(minValue);
		minValueRef.current = minValue;
		const maxValueRef = useRef(maxValue);
		maxValueRef.current = maxValue;
		const wrapRef = useRef(wrap);
		wrapRef.current = wrap;
		const onChangeFuncRef = useRef(onChangeFunc);
		onChangeFuncRef.current = onChangeFunc;

		const clamp = (val: number): number => {
			let result = val;
			if (result < minValueRef.current) result = minValueRef.current;
			if (maxValueRef.current !== undefined && result > maxValueRef.current) {
				result = maxValueRef.current;
			}
			return result;
		};

		const initialValue = clamp(prefillValue ?? minValue);
		const [value, setValue] = useState<number>(initialValue);
		const valueRef = useRef<number>(initialValue);
		// The text being typed, while it is not the value: a field the user is
		// emptying or retyping keeps their keystrokes (a minimum of 8 would
		// otherwise turn "1", "" and "2" each into 8, and "24" into "824",
		// clamped to the maximum), and is clamped when it is committed.
		const [draft, setDraft] = useState<string | null>(null);
		const draftRef = useRef<string | null>(null);
		const setDraftText = (text: string | null) => {
			draftRef.current = text;
			setDraft(text);
		};

		// The value last reported to the host, or given by it: a committed
		// draft is reported when it differs from this (a typed value in range
		// was reported as it was typed).
		const reportedRef = useRef<number>(initialValue);

		// The host's value is the one it holds now, so a commit compares with
		// it: a field that committed 8, then had 12 given back (another theme,
		// a reset), reports a second 8. A draft that reads as that value (the
		// host echoing an "08" it was given as 8) is kept, so leaving the
		// field still writes it as "8"; any other draft gives way.
		// biome-ignore lint/correctness/useExhaustiveDependencies: clamp reads only refs, so it is current on every call; re-sync only when the prefill changes
		useEffect(() => {
			if (prefillValue !== undefined) {
				const clamped = clamp(prefillValue);
				valueRef.current = clamped;
				reportedRef.current = clamped;
				setValue(clamped);
				const text = draftRef.current;
				const echoed =
					text !== null && text.trim() !== "" && Number(text) === clamped;
				if (!echoed) setDraftText(null);
			}
		}, [prefillValue]);

		const inputWidth = (() => {
			const candidates = [String(minValue)];
			if (maxValue !== undefined) candidates.push(String(maxValue));
			const maxLen = Math.max(...candidates.map((s) => s.length));
			return `${maxLen + 2}ch`;
		})();

		const notifyChange = (val: number) => {
			onChangeFuncRef.current?.({
				target: { value: String(val) },
			} as ChangeEvent<HTMLInputElement>);
		};

		// A step past an end lands that far into the range from the other end
		// (the range's span counted in whole units, `max - min + 1`), with
		// `wrap` and both ends set; otherwise the clamp.
		const wrapOrClamp = (val: number): number => {
			const max = maxValueRef.current;
			const min = minValueRef.current;
			if (!wrapRef.current || max === undefined || max < min) return clamp(val);
			const span = max - min + 1;
			if (val > max) return min + ((val - max - 1) % span);
			if (val < min) return max - ((min - val - 1) % span);
			return val;
		};

		// Ends the typing: a number is clamped to the range and becomes the
		// value, reported when it differs from the last one reported (a typed
		// value in range was reported as it was typed); text that is no number
		// (an emptied field) takes back the value it had. `report: false`
		// leaves the report to the caller (a step, which reports its own).
		const commitDraft = (report = true) => {
			const text = draftRef.current;
			if (text === null) return;
			setDraftText(null);
			const num = text.trim() === "" ? Number.NaN : Number(text);
			if (!Number.isFinite(num)) return;
			const clamped = clamp(num);
			valueRef.current = clamped;
			setValue(clamped);
			// React leaves a number field's text alone while it reads as the
			// value ("08" for 8), so the committed text is written here.
			const field = inputRef.current;
			if (field && field.value !== String(clamped))
				field.value = String(clamped);
			if (report && clamped !== reportedRef.current) {
				reportedRef.current = clamped;
				notifyChange(clamped);
			}
		};

		const applyDelta = (direction: 1 | -1, step: number) => {
			commitDraft(false);
			const next = wrapOrClamp(valueRef.current + direction * step);
			valueRef.current = next;
			setValue(next);
			reportedRef.current = next;
			notifyChange(next);
		};

		// The step grows ×10 for every STEP_ESCALATION_MS the arrow is held.
		const handleStep = (direction: 1 | -1, heldMs: number) => {
			const magnitude = Math.floor(heldMs / STEP_ESCALATION_MS);
			applyDelta(direction, 10 ** magnitude);
		};

		const handleOnChangeFunc: ChangeEventHandler<HTMLInputElement> = (e) => {
			const text = e.target.value;
			const num = text.trim() === "" ? Number.NaN : Number(text);
			track("selected", { ...analyticsArgs, selected: text });
			// A value in range is the value at once, and reported; anything else
			// (a first digit under the minimum, an emptied field, a number past
			// the maximum) stays the field's text until it is committed.
			if (Number.isFinite(num) && clamp(num) === num) {
				setDraftText(text === String(num) ? null : text);
				valueRef.current = num;
				setValue(num);
				reportedRef.current = num;
				if (onChangeFunc) onChangeFunc(e);
				return;
			}
			setDraftText(text);
		};

		const handleOnKeyDown: KeyboardEventHandler<HTMLInputElement> = (e) => {
			if (e.key === "Enter") {
				commitDraft();
				if (onEnterFunc) {
					onEnterFunc();
					return;
				}
			}
			// Up and Down Arrow step by one unit, as the little arrows do: the
			// native number field stepped on them too, but past the clamp,
			// reporting a value beyond the range (WIG Ch.7 "Spin Boxes",
			// p.128: "with the focus, UP/DOWN ARROW change the value"). A
			// modified arrow stays the browser's.
			if (
				(e.key === "ArrowUp" || e.key === "ArrowDown") &&
				!e.altKey &&
				!e.ctrlKey &&
				!e.metaKey &&
				!e.shiftKey
			) {
				e.preventDefault();
				if (disabled) return;
				applyDelta(e.key === "ArrowUp" ? 1 : -1, 1);
				// A keyboard step was the field's own change before, so it is
				// tracked as one still.
				track("selected", {
					...analyticsArgs,
					selected: String(valueRef.current),
				});
			}
		};

		return (
			<div
				className={classNames(
					"classicySpinnerHolder",
					labelPositionClass(labelPosition),
					className,
				)}
				style={style}
			>
				{labelTitle && (
					<ClassicyControlLabel
						label={labelTitle}
						labelFor={id}
						labelSize={labelSize}
						disabled={labelDisabled ?? disabled}
					/>
				)}
				<div className="classicySpinnerInputGroup classicyLittleArrowsGroup">
					<input
						id={id}
						tabIndex={0}
						onChange={handleOnChangeFunc}
						onKeyDown={handleOnKeyDown}
						onBlur={() => commitDraft()}
						onMouseDown={textMenu?.onMouseDown}
						onContextMenu={textMenu?.onContextMenu}
						name={id}
						type="number"
						ref={setInputRef}
						disabled={disabled}
						value={draft ?? value}
						placeholder={placeholder ? String(placeholder) : undefined}
						autoComplete="off"
						className={classNames(
							"classicySpinner",
							isDefault ? "classicySpinnerDefault" : "",
						)}
						style={
							{
								"--classicy-spinner-width": inputWidth,
								...(backgroundColor
									? { "--classicy-spinner-background": backgroundColor }
									: {}),
							} as CSSProperties
						}
					/>
					<ClassicyLittleArrows
						disabled={disabled}
						repeatIntervalMs={REPEAT_INTERVAL_MS}
						onStep={handleStep}
						focusTarget={inputRef}
					/>
				</div>
			</div>
		);
	});
