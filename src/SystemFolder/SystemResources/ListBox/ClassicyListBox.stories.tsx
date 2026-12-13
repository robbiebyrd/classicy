import {
	appearanceHooksParameters,
	ClassicyAppearanceProbe,
} from "@sb/ClassicyAppearanceProbe";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentProps } from "react";
import { useState } from "react";
import { fn } from "storybook/test";
import { ClassicyListBox } from "./ClassicyListBox";

/**
 * A scrolling list of rows to select from. Use it in place of `<select
 * multiple>` or `<select size>`.
 *
 * It selects one row or many. With many, a click replaces the selection, a
 * ⌘-click or Ctrl-click toggles one row, and a Shift-click extends a range.
 */
const meta = {
	title: "Controls/ListBox",
	component: ClassicyListBox,
	decorators: [(Story) => <div style={{ width: 240 }}>{<Story />}</div>],
	args: { onChangeFunc: fn(), onActivateFunc: fn() },
} satisfies Meta<typeof ClassicyListBox>;

export default meta;
type Story = StoryObj<typeof meta>;

const fonts = [
	{ value: "chicago", label: "Chicago" },
	{ value: "charcoal", label: "Charcoal" },
	{ value: "geneva", label: "Geneva" },
	{ value: "monaco", label: "Monaco" },
	{ value: "new-york", label: "New York" },
	{ value: "palatino", label: "Palatino" },
];

/**
 * Single selection (the default). Tab in, then use the arrows or type a name:
 * the selection follows the keyboard, and Enter or a double-click activates.
 */
export const Single: Story = {
	args: {
		id: "listbox-single",
		label: "Font",
		options: fonts,
	},
};

/**
 * Rows that fit: three rows in a list of six (it shrinks to its rows, as the
 * Control Strip control panel's does). Its vertical bar stays in the `fits`
 * state with no thumb under Platinum, and nothing scrolls: each row's label
 * is one row tall (finder round 3, round 2's finding 1).
 * `bin/check-list-geometry.ts` measures it.
 */
export const Fits: Story = {
	args: {
		id: "listbox-fits",
		label: "Installed modules",
		visibleRows: 6,
		options: fonts.slice(0, 3),
	},
};

/**
 * Exactly as many rows as show (six of six, Easy Open's list): its rows end
 * at the viewport's bottom with nothing to scroll.
 */
export const ExactlyVisibleRows: Story = {
	args: {
		id: "listbox-exact",
		label: "Font",
		visibleRows: 6,
		options: fonts,
	},
};

/** Multi selection: ⌘/Ctrl-click toggles, Shift-click (or Shift-arrows) extends a range. */
export const MultiSelect: Story = {
	args: {
		id: "listbox-multi",
		label: "Install fonts",
		selectionMode: "multi",
		options: fonts,
	},
};

/**
 * `checkboxes` on a multi list: a check box before each row, a click or Space
 * toggling that row alone and the arrows moving without choosing (WIG Ch.7
 * "Extended and Multiple Selection List Boxes", pp.122-123, Figure 7.15).
 * The base sheet hides the box, so under Platinum and System 7 the chosen
 * rows highlight as in any multi list; Windows 98 draws the flat check box
 * and leaves the chosen rows plain.
 */
export const Checkboxes: Story = {
	args: {
		id: "listbox-checkboxes",
		label: "Components",
		selectionMode: "multi",
		checkboxes: true,
		options: fonts,
	},
};

/**
 * `visibleRows` caps the height at four rows so the list scrolls; a disabled
 * option is dimmed and cannot be selected.
 */
export const ScrollingWithDisabled: Story = {
	args: {
		id: "listbox-scroll",
		label: "Choose a printer",
		visibleRows: 4,
		options: [
			{ value: "lw", label: "LaserWriter 8500" },
			{ value: "sw", label: "StyleWriter 1200" },
			{ value: "iw", label: "ImageWriter II", disabled: true },
			{ value: "cl", label: "Color LaserWriter" },
			{ value: "dw", label: "DeskWriter 600" },
			{ value: "pb", label: "Personal LaserWriter" },
		],
	},
};

/**
 * Controlled use: the story owns `selected` and feeds `onChangeFunc` back into
 * it, starting with two fonts already chosen.
 */
export const Controlled: Story = {
	args: {
		id: "listbox-controlled",
		label: "Install fonts",
		selectionMode: "multi",
		options: fonts,
	},
	render: (args) => {
		const [selected, setSelected] = useState(["geneva", "monaco"]);
		return (
			<ClassicyListBox
				{...args}
				selected={selected}
				onChangeFunc={(values) => {
					args.onChangeFunc?.(values);
					setSelected(values);
				}}
			/>
		);
	},
};

/**
 * The Appearance Package hook surface, under the Storybook probe package:
 * every root `decorate()` reaches is outlined (green while pressed), and every
 * event the component emits is logged in the Actions panel.
 */
export const AppearanceHooks: Story = {
	args: Single.args,
	render: (args: ComponentProps<typeof ClassicyListBox>) => (
		<ClassicyAppearanceProbe>
			<ClassicyListBox {...args} />
		</ClassicyAppearanceProbe>
	),
	parameters: appearanceHooksParameters(),
};
