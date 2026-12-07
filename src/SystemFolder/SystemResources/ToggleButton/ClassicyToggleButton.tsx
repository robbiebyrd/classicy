import {
	type ComponentPropsWithoutRef,
	forwardRef,
	type MouseEvent,
	useEffect,
	useState,
} from "react";
import { ClassicyButton } from "@/SystemFolder/SystemResources/Button/ClassicyButton";

export type ClassicyToggleButtonProps = Omit<
	ComponentPropsWithoutRef<typeof ClassicyButton>,
	"depressed" | "aria-pressed"
> & {
	/**
	 * Latched (held down) or released. Seeds the button's own state and
	 * re-syncs it whenever the prop changes; clicks still toggle it locally,
	 * as `ClassicyCheckbox`'s `checked` does. Defaults to `false`.
	 */
	pressed?: boolean;
	/** Called with the new value each time a click latches or releases it. */
	onChangeFunc?: (pressed: boolean) => void;
};

/**
 * A push button that latches: one click holds it down, the next releases it
 * (issue #359). It is `ClassicyButton` with its `depressed` prop driven by
 * the latched state, so it draws each package's pressed push button
 * (`.classicyButton.pressed`) and sounds, tracks and passes props through as
 * `ClassicyButton` does. `aria-pressed` is `true` while latched and `false`
 * while released. A disabled button does not toggle.
 *
 * `onClickFunc` still gets the click event; `onChangeFunc` gets the new
 * value. For the bevel look use `ClassicyBevelButton mode="toggle"`.
 *
 * ```tsx
 * <ClassicyToggleButton pressed={bold} onChangeFunc={setBold}>
 *     Bold
 * </ClassicyToggleButton>
 * ```
 */
export const ClassicyToggleButton = forwardRef<
	HTMLButtonElement,
	ClassicyToggleButtonProps
>(({ pressed, onChangeFunc, onClickFunc, disabled = false, ...rest }, ref) => {
	const [latched, setLatched] = useState<boolean>(pressed ?? false);
	useEffect(() => {
		setLatched(pressed ?? false);
	}, [pressed]);

	const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
		onClickFunc?.(e);
		if (disabled) return;
		const next = !latched;
		setLatched(next);
		onChangeFunc?.(next);
	};

	return (
		<ClassicyButton
			{...rest}
			ref={ref}
			disabled={disabled}
			depressed={latched}
			aria-pressed={latched}
			onClickFunc={handleClick}
		/>
	);
});

ClassicyToggleButton.displayName = "ClassicyToggleButton";
