import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { resolveClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { ClassicyButtonBar } from "./ClassicyButtonBar";

const meta = {
	title: "Controls/ButtonBar",
	component: ClassicyButtonBar,
} satisfies Meta<typeof ClassicyButtonBar>;

export default meta;
// Every story draws the component itself in `render`, so the stories are
// typed against the component (every arg optional), not `typeof meta`.
type Story = StoryObj<typeof ClassicyButtonBar>;

const PROTOCOLS = [
	{ value: "http:", label: "HTTP" },
	{ value: "https:", label: "HTTPS" },
	{ value: "ws:", label: "WS" },
	{ value: "wss:", label: "WSS" },
] as const;

type Protocol = (typeof PROTOCOLS)[number]["value"];

/**
 * The Browser's Settings window's protocol choice: one button pressed at a
 * time. Click a button, or focus the bar and use the arrow keys.
 */
export const Protocols: Story = {
	render: function Render() {
		const [protocol, setProtocol] = useState<Protocol>("wss:");
		return (
			<ClassicyButtonBar
				label="Protocol"
				options={PROTOCOLS}
				value={protocol}
				onChangeFunc={setProtocol}
			/>
		);
	},
};

/** The whole bar dimmed, its choice still shown. */
export const Disabled: Story = {
	render: () => (
		<ClassicyButtonBar
			label="Protocol"
			options={PROTOCOLS}
			value="https:"
			disabled
		/>
	),
};

/** One choice dimmed: the arrow keys pass over it. */
export const OneChoiceDisabled: Story = {
	render: function Render() {
		const [protocol, setProtocol] = useState<Protocol>("http:");
		return (
			<ClassicyButtonBar
				label="Protocol"
				options={PROTOCOLS.map((opt) =>
					opt.value === "ws:" ? { ...opt, disabled: true } : opt,
				)}
				value={protocol}
				onChangeFunc={setProtocol}
			/>
		);
	},
};

// A bundled icon, so the story renders when Storybook is served from a
// sub-path (a PR preview).
const icon = (): string => resolveClassicyAsset("icons", "system.info") ?? "";

/** Icon-only choices, each named by its `iconAlt`. */
export const Icons: Story = {
	render: function Render() {
		const [align, setAlign] = useState("left");
		return (
			<ClassicyButtonBar
				label="Alignment"
				options={["left", "center", "right"].map((value) => ({
					value,
					icon: icon(),
					iconAlt: value,
				}))}
				value={align}
				onChangeFunc={setAlign}
			/>
		);
	},
};
