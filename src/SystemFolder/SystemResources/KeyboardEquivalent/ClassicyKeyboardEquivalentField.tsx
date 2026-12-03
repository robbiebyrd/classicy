import "./ClassicyKeyboardEquivalent.scss";
import classNames from "classnames";
import {
	type CSSProperties,
	type FC as FunctionalComponent,
	useState,
} from "react";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import { ClassicyButton } from "@/SystemFolder/SystemResources/Button/ClassicyButton";
import { ClassicyControlGroup } from "@/SystemFolder/SystemResources/ControlGroup/ClassicyControlGroup";
import {
	ClassicyKeyboardEquivalentDialog,
	type ClassicyKeyboardEquivalentDialogProps,
} from "@/SystemFolder/SystemResources/KeyboardEquivalent/ClassicyKeyboardEquivalentDialog";
import { spellKeyboardEquivalent } from "@/SystemFolder/SystemResources/KeyboardEquivalent/ClassicyKeyboardEquivalentRules";
import { ClassicyOutput } from "@/SystemFolder/SystemResources/Output/ClassicyOutput";

export type ClassicyKeyboardEquivalentFieldProps = Omit<
	ClassicyKeyboardEquivalentDialogProps,
	| "id"
	| "initialValue"
	| "current"
	| "onConfirm"
	| "onCancel"
	| "className"
	| "style"
> & {
	/** Id of the button; the display gets `${id}-value` and the dialog window `${id}-dialog`. */
	id: string;
	/** Group-box title (and the display's accessible name). Defaults to "Current keyboard equivalent". */
	label?: string;
	/** The current keyboard equivalent, in any form `parseKeyboardShortcut` reads. */
	value?: string;
	/** Called with the newly defined equivalent, in display form ("⌃⌘S"). */
	onChange: (shortcut: string) => void;
	/** Label of the button that opens the dialog. Defaults to "Change keyboard equivalent…". */
	buttonLabel?: string;
	/** Disables the button so the equivalent cannot be changed. Defaults to `false`. */
	disabled?: boolean;
	/**
	 * `false` draws the display and the button with no group box around
	 * them, `label` then only their accessible name, for a place that titles
	 * them itself (an Apple Guide page, whose lines a group box would pass).
	 * Defaults to `true`.
	 */
	groupBox?: boolean;
	/** Extra class names, merged onto the root control group (or, with no group box, the field's row) (the recording dialog is a separate window) after the component's own. */
	className?: string;
	/** Inline style, merged onto the root control group (the recording dialog is a separate window) after the component's own. */
	style?: CSSProperties;
};

/**
 * A user-definable keyboard equivalent (HIGOS8 Ch.6 "Keyboard Equivalent
 * Support", p.120, Figure 6-8): the current equivalent displayed in a group
 * box with a button for redefining it. The button opens
 * ClassicyKeyboardEquivalentDialog; a confirmed combination is handed to
 * `onChange`, and the field shows whatever `value` it is given back.
 *
 * Pass the owning app's id as `appId`: the dialog is a window of that app, and
 * only an open app's windows are positioned (and centered) by the store.
 *
 * The field is controlled — it shows `value` spelled out (`⌃ + ⌘ + S`;
 * `Ctrl+S` under a package that spells shortcuts by name, Windows 98) and
 * reports the new equivalent in menu-item form (`"⌃⌘S"`), ready for a
 * `ClassicyMenuItem`'s `keyboardShortcut`. The dialog's rules come through
 * too: a combination without ⌘ (or a function key) is refused unless
 * `requireCommandKey={false}`, `inUse` conflicts are refused naming their
 * owner (build it from your menus with `keyboardEquivalentsInUse`), and
 * `validate` adds rules of your own.
 */
export const ClassicyKeyboardEquivalentField: FunctionalComponent<
	ClassicyKeyboardEquivalentFieldProps
> = ({
	id,
	label = "Current keyboard equivalent",
	value = "",
	onChange,
	buttonLabel = "Change keyboard equivalent…",
	disabled = false,
	groupBox = true,
	className,
	style,
	...dialogProps
}) => {
	const [editing, setEditing] = useState(false);
	const layout = useClassicyAppearanceLayout();

	const field = (
		<>
			<div
				className={classNames(
					"classicyKeyboardEquivalentField",
					!groupBox && className,
				)}
				style={groupBox ? undefined : style}
			>
				<ClassicyOutput
					id={`${id}-value`}
					className="classicyKeyboardEquivalentDisplay"
					ariaLabel={label}
					// A no-break space keeps an empty display at its full height.
					value={spellKeyboardEquivalent(value, layout) || " "}
				/>
				<ClassicyButton
					id={id}
					disabled={disabled}
					onClickFunc={() => setEditing(true)}
				>
					{buttonLabel}
				</ClassicyButton>
			</div>
			{editing && (
				<ClassicyKeyboardEquivalentDialog
					{...dialogProps}
					id={`${id}-dialog`}
					initialValue={value}
					current={value}
					onConfirm={(shortcut) => {
						setEditing(false);
						onChange(shortcut);
					}}
					onCancel={() => setEditing(false)}
				/>
			)}
		</>
	);
	if (!groupBox) return field;
	return (
		<ClassicyControlGroup label={label} className={className} style={style}>
			{field}
		</ClassicyControlGroup>
	);
};
