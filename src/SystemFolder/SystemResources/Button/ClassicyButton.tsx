import "./ClassicyButton.scss";
import classNames from "classnames";
import {
	type ButtonHTMLAttributes,
	forwardRef,
	type KeyboardEvent,
	type MouseEvent,
	type MouseEventHandler,
	type PropsWithChildren,
	useEffect,
	useRef,
	useState,
} from "react";
import { useClassicyAppearance } from "@/Appearance/useClassicyAppearance";
import { withClassicyAppearanceInput } from "@/Appearance/useClassicyAppearanceInput.internal";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import { useClassicyMergedRef } from "@/Appearance/useClassicyMergedRef.internal";
import { useClassicyAnalytics } from "@/SystemFolder/SystemResources/Analytics/useClassicyAnalytics";
import { useClassicyLabelAccessKey } from "@/SystemFolder/SystemResources/ControlLabel/useClassicyLabelAccessKey.internal";
import {
	useClassicyKeyPress,
	useClassicyPointerPress,
} from "@/SystemFolder/SystemResources/File/ClassicyPointerStreamLost.internal";
import {
	classicyNodeText,
	renderClassicyAccessKeyNode,
} from "@/SystemFolder/SystemResources/Keyboard/ClassicyAccessKeys.internal";

type ClassicyButtonProps = PropsWithChildren<{
	/**
	 * Draws the default-button ring (HIGOS8 "Default Buttons", p.23) — the
	 * dialog's most likely action. Visual only: Return/Enter triggering it is
	 * the dialog's job (`ClassicyForm` with `buttonType="submit"`,
	 * `ClassicyAlert`). Defaults to `false`.
	 */
	isDefault?: boolean;
	/** Dims the button and blocks clicks, sounds and the key flash. Defaults to `false`. */
	disabled?: boolean;
	/** Click handler (mouse, or Return/Space on the focused button). */
	onClickFunc?: MouseEventHandler<HTMLButtonElement>;
	/**
	 * `rectangle` is the standard rounded push button; `square` is a fixed
	 * square box for a glyph or icon (padding variants are ignored). Defaults
	 * to `rectangle`.
	 */
	buttonShape?: "rectangle" | "square";
	/** `small` shrinks the box and type; unset is the standard (medium) size. */
	buttonSize?: "medium" | "small";
	/**
	 * Native `type` of the underlying `<button>`. Use `submit` for the
	 * confirming button inside a `ClassicyForm`. Defaults to `button`.
	 */
	buttonType?: "button" | "submit" | "reset";
	/** When true, holds the button in its pressed/active visual state. Defaults to `false`. */
	depressed?: boolean;
	/** Inner spacing variant; scales off --window-padding-size. Ignored for square buttons. Defaults to `md`. */
	padding?: "sm" | "md" | "lg" | "xl";
	/** Outer spacing variant; scales off --window-padding-size. Defaults to `md`. */
	margin?: "sm" | "md" | "lg" | "xl";
	/**
	 * The button's access key (mnemonic), one character of its text (WIG
	 * Ch.4 "Access Keys" (p.27); Ch.8 "Navigation in Secondary Windows"
	 * (pp.148-149); Appendix B Table B.5 (p.360)): Alt and the key, in the
	 * window holding focus, focuses and clicks it, and so does the key alone
	 * while focus is on a button, a check box or an option button. Its first
	 * match in the text, the key's own case first, is wrapped in `<span
	 * data-classicy-part="access-key">`, which a package underlines (Windows
	 * 98 does). One register with `ClassicyControlLabel`'s keys
	 * (`useClassicyLabelAccessKey`): unique among a window's controls, a
	 * menu bar's title taking Alt and the key first outside a modal window,
	 * and ahead of a menu item's Option chord. Read only under the package's
	 * `layout.menu.accessKeys`; under `"auto"` (Windows 98) a button given
	 * none takes the first character of its text no other control of its
	 * window holds, except OK and Cancel, which Return and Escape reach
	 * (Table B.5: "Avoid assigning access keys to OK and Cancel"). `""`
	 * gives it none. Under a package without access keys (Platinum, System
	 * 7) it is the native `accesskey` attribute, as it always was.
	 */
	accessKey?: string;
}> &
	Omit<
		ButtonHTMLAttributes<HTMLButtonElement>,
		"onClick" | "type" | "disabled" | "onMouseDown" | "onMouseUp"
	>;

const paddingVariantClass = {
	sm: "classicyButtonPaddingSm",
	md: "classicyButtonPaddingMd",
	lg: "classicyButtonPaddingLg",
	xl: "classicyButtonPaddingXl",
} as const;

const marginVariantClass = {
	sm: "classicyButtonMarginSm",
	md: "classicyButtonMarginMd",
	lg: "classicyButtonMarginLg",
	xl: "classicyButtonMarginXl",
} as const;

// Mac OS 8 HIG keyboard-activation flash: when a button is activated from the
// keyboard (Return/Enter or Space on the focused button) it briefly highlights
// so the action reads as a real "press". The HIG describes an ~8-tick blink
// (a tick is 1/60 s ≈ 16.7 ms → ~133 ms); 125 ms is the conventional value.
const KEY_ACTIVE_MS = 125;

const isActivationKey = (key: string): boolean =>
	key === "Enter" || key === " " || key === "Spacebar";

// The buttons Return and Escape reach, which take no automatic access key
// (WIG Appendix B Table B.5, p.360).
const NO_AUTOMATIC_ACCESS_KEY = new Set(["ok", "cancel"]);

/**
 * The Platinum push button (HIGOS8 Ch.2 "Push Buttons", p.21) — use it
 * wherever you would reach for a raw `<button>`; it renders a real `<button>`
 * and forwards its ref. Short labels still get the HIG minimum width, so an
 * OK/Cancel pair lines up.
 *
 * Pressing plays the click-down/click-up sounds (the appearance package's
 * press/release hooks), and activating the focused button with Return/Enter or
 * Space flashes the pressed state for about 8 ticks, as the HIG describes.
 * Every click is reported to analytics as `click`. Any other `<button>`
 * attribute (`aria-*`, `id`, `title`, …) passes through; `onClick`, `type`,
 * `onMouseDown` and `onMouseUp` are owned by the component — use `onClickFunc`
 * and `buttonType` instead.
 *
 * For a push button that latches use `ClassicyToggleButton`; for latching,
 * toggle, radio, icon or pop-up bevel buttons use `ClassicyBevelButton`; for the "?" help button use `ClassicyHelpButton`.
 *
 * ```tsx
 * <ClassicyButton onClickFunc={cancel}>Cancel</ClassicyButton>
 * <ClassicyButton isDefault buttonType="submit">OK</ClassicyButton>
 * ```
 */
export const ClassicyButton = forwardRef<
	HTMLButtonElement,
	ClassicyButtonProps
>(
	(
		{
			isDefault = false,
			buttonType = "button",
			buttonShape = "rectangle",
			buttonSize,
			disabled = false,
			depressed = false,
			padding = "md",
			margin = "md",
			onClickFunc,
			accessKey,
			children,
			onKeyDown,
			onKeyUp,
			className,
			style,
			"aria-pressed": ariaPressed,
			...rest
		},
		ref,
	) => {
		const { track } = useClassicyAnalytics();
		const analyticsArgs = { type: "ClassicyButton", isDefault, disabled };

		// ~8-tick keyboard-activation highlight. Purely visual — the browser still
		// performs the real activation (click) for Enter/Space on a focused button,
		// so this does NOT hijack Enter globally; it only reacts to THIS button's
		// own keydown.
		const [keyActive, setKeyActive] = useState(false);
		const keyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
			undefined,
		);

		useEffect(
			() => () => {
				if (keyTimer.current) clearTimeout(keyTimer.current);
			},
			[],
		);

		// The root element for the appearance hook, merged with the forwarded
		// ref so callers keep receiving the <button>.
		const [buttonRef, setButtonRef] =
			useClassicyMergedRef<HTMLButtonElement>(ref);
		const appearance = useClassicyAppearance(
			"Button",
			{ default: isDefault, pressed: depressed || keyActive },
			buttonRef,
		);

		// Its access key: one register with the labels', the button its own
		// label and control. Without the package's `layout.menu.accessKeys`
		// (Platinum, System 7) none, and `accessKey` stays the native attribute.
		const accessKeysOn =
			useClassicyAppearanceLayout().menu?.accessKeys !== undefined;
		const text = classicyNodeText(children);
		const buttonAccessKey = useClassicyLabelAccessKey({
			labelRef: buttonRef,
			holderRef: buttonRef,
			text,
			accessKey:
				accessKey ??
				(NO_AUTOMATIC_ACCESS_KEY.has(text.trim().toLowerCase())
					? ""
					: undefined),
			labelFor: undefined,
		});

		// A mouse press ends in exactly one `release`: over the button, let go
		// elsewhere (`canceled`), or, when its pointer stream is lost (the
		// window blurs, a pointercancel, the page is hidden), lost.
		const { watchPress, releasedOver } = useClassicyPointerPress();
		// So does a keyboard press: at its keyup, or canceled, when the window
		// loses focus (lost) or focus leaves the button before it. A canceled
		// press's late keyup is prevented, so the browser clicks nothing for it.
		const { watchKeyPress, releaseKey } = useClassicyKeyPress(buttonRef);

		const onHandleFunc = (e: MouseEvent<HTMLButtonElement>) => {
			appearance.emit("click", withClassicyAppearanceInput());
			track("click", { ...analyticsArgs });
			if (onClickFunc) {
				onClickFunc(e);
			}
		};

		const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
			if (!disabled && !e.repeat && isActivationKey(e.key)) {
				setKeyActive(true);
				appearance.emit("press", withClassicyAppearanceInput());
				if (keyTimer.current) clearTimeout(keyTimer.current);
				keyTimer.current = setTimeout(() => setKeyActive(false), KEY_ACTIVE_MS);
				watchKeyPress(e.key, (lost) => {
					if (keyTimer.current) clearTimeout(keyTimer.current);
					setKeyActive(false);
					appearance.emit("release", {
						input: "keyboard",
						lost,
						canceled: true,
					});
				});
			}
			onKeyDown?.(e);
		};

		const handleKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
			if (isActivationKey(e.key) && releaseKey(e) && !disabled) {
				appearance.emit(
					"release",
					withClassicyAppearanceInput({ lost: false, canceled: false }),
				);
			}
			onKeyUp?.(e);
		};

		return (
			<button
				{...appearance.attrs}
				{...rest}
				// Without access keys (Platinum, System 7) a given `accessKey`
				// is the native attribute, passed through as before.
				{...(accessKeysOn || accessKey === undefined ? {} : { accessKey })}
				ref={setButtonRef}
				type={buttonType}
				tabIndex={0}
				className={classNames(
					"classicyButton",
					appearance.className,
					buttonShape === "square" ? "classicyButtonShapeSquare" : "",
					buttonSize === "small" ? "classicyButtonSmall" : "",
					keyActive ? "classicyButtonKeyActive" : "",
					buttonShape !== "square" ? paddingVariantClass[padding] : "",
					marginVariantClass[margin],
					className,
				)}
				style={appearance.style ? { ...appearance.style, ...style } : style}
				// A caller's own `aria-pressed` wins (`ClassicyToggleButton`
				// says `false` while released); else held or flashing.
				aria-pressed={ariaPressed ?? (depressed || keyActive || undefined)}
				onClick={onHandleFunc}
				onMouseDown={() => {
					appearance.emit("press", withClassicyAppearanceInput());
					watchPress({
						isOver: (target) =>
							target instanceof Node && !!buttonRef.current?.contains(target),
						onRelease: (canceled) =>
							appearance.emit(
								"release",
								canceled
									? { input: "pointer", lost: false, canceled }
									: withClassicyAppearanceInput({ lost: false, canceled }),
							),
						onLost: () =>
							appearance.emit("release", {
								input: "pointer",
								lost: true,
								canceled: true,
							}),
					});
				}}
				// A release here with no press of its own behind it (pressed
				// elsewhere); the press's own release was reported above.
				onMouseUp={(e) => {
					if (releasedOver(e.nativeEvent)) return;
					appearance.emit(
						"release",
						withClassicyAppearanceInput({ lost: false, canceled: false }),
					);
				}}
				onKeyDown={handleKeyDown}
				onKeyUp={handleKeyUp}
				disabled={disabled}
			>
				{renderClassicyAccessKeyNode(children, buttonAccessKey)}
			</button>
		);
	},
);

ClassicyButton.displayName = "ClassicyButton";
