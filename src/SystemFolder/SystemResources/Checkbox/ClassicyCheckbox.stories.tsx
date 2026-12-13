import {
	appearanceHooksParameters,
	ClassicyAppearanceProbe,
} from "@sb/ClassicyAppearanceProbe";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";
import { ClassicyCheckbox } from "./ClassicyCheckbox";

/**
 * A checkbox: a setting that is on or off, whatever the settings around it
 * are. Use it in place of `<input type="checkbox">`, which it renders.
 *
 * It has a third, mixed state for a setting that is on for only part of a
 * selection. Clicking the box or its label toggles it.
 */
const meta = {
	title: "Controls/Checkbox",
	component: ClassicyCheckbox,
	args: { onClickFunc: fn() },
} satisfies Meta<typeof ClassicyCheckbox>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The on state, drawn with the standard checkmark. */
export const Checked: Story = {
	args: { id: "cb-checked", checked: true, label: "Enable AppleTalk" },
};

/** The off state. Click the box or its label to toggle it; `onClickFunc` receives the new value. */
export const Unchecked: Story = {
	args: { id: "cb-unchecked", checked: false, label: "Show Balloons" },
};

/**
 * The mixed state: a dash meaning "on for part of the selection". It shows
 * regardless of `checked` until the caller clears `mixed`.
 */
export const Mixed: Story = {
	args: { id: "cb-mixed", mixed: true, label: "Partially Selected" },
};

/** A disabled checkbox keeps its value but dims, along with its label, and ignores clicks. */
export const Disabled: Story = {
	args: { id: "cb-disabled", disabled: true, checked: true, label: "Locked" },
};

/**
 * `isDefault` rings the box in the theme accent color while it is on or
 * pressed: the same emphasis a default radio button gets.
 */
export const Default: Story = {
	args: {
		id: "cb-default",
		checked: true,
		isDefault: true,
		label: "Use as default",
	},
};

/**
 * `mark="x"` swaps the checkmark for an "x": the HIG's localization opt-in
 * (p.28) for locales where a checkmark is not culturally acceptable.
 */
export const XMark: Story = {
	args: {
		id: "cb-x-mark",
		checked: true,
		mark: "x",
		label: "Enable AppleTalk",
	},
};

/** `labelPosition="left"` puts the label before the box. */
export const LabelOnLeft: Story = {
	args: {
		id: "cb-label-left",
		checked: true,
		labelPosition: "left",
		label: "Remember password",
	},
};

/**
 * The Appearance Package hook surface, under the Storybook probe package:
 * every root `decorate()` reaches is outlined (green while pressed), and every
 * event the component emits is logged in the Actions panel.
 */
export const AppearanceHooks: Story = {
	args: Checked.args,
	render: (args: ComponentProps<typeof ClassicyCheckbox>) => (
		<ClassicyAppearanceProbe>
			<ClassicyCheckbox {...args} />
		</ClassicyAppearanceProbe>
	),
	parameters: appearanceHooksParameters(),
};
