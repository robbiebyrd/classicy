import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { fn } from "storybook/test";
import { ClassicyToggleButton } from "./ClassicyToggleButton";

/**
 * A push button that stays down: one click presses it in, and the next
 * releases it. Use it for a mode that is on or off.
 *
 * While it is on, it is drawn as the package's pressed push button.
 */
const meta = {
	title: "Controls/ToggleButton",
	component: ClassicyToggleButton,
	args: {
		children: "Bold",
		onChangeFunc: fn(),
	},
} satisfies Meta<typeof ClassicyToggleButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Released (off): a click latches it down, a second click releases it. */
export const Default: Story = {};

/** Latched (on): drawn as the package's pressed push button. */
export const Pressed: Story = {
	args: { pressed: true },
};

/** Disabled: dimmed, and clicks do not toggle it. */
export const Disabled: Story = {
	args: { disabled: true, children: "Disabled" },
};

/** Disabled while latched. */
export const DisabledPressed: Story = {
	args: { disabled: true, pressed: true, children: "Disabled" },
};

/** Controlled: the parent holds the value and shows it beside the button. */
export const Controlled: Story = {
	render: (args) => {
		const [on, setOn] = useState(false);
		return (
			<div>
				<ClassicyToggleButton
					{...args}
					pressed={on}
					onChangeFunc={(next) => {
						setOn(next);
						args.onChangeFunc?.(next);
					}}
				/>
				<span>{on ? "On" : "Off"}</span>
			</div>
		);
	},
};
