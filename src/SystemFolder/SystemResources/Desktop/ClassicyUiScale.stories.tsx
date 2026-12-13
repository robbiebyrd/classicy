import { desktopParameters, StoryApp } from "@sb/helpers";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useMemo } from "react";
import { fn } from "storybook/test";
import { ClassicyContextualMenuTarget } from "@/SystemFolder/SystemResources/ContextualMenu/ClassicyContextualMenuTarget";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { ClassicyPopUpMenu } from "@/SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenu";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import { ClassicyDesktop } from "./ClassicyDesktop";

// Desktop stories rendered at a whole-interface scale (#365), for the browser
// checks (bin/check-menus-on-desktop.ts, bin/check-window-caps.ts): the
// decorator seeds `parameters.classicy.uiScale` into the store, so the desktop
// root is drawn at that CSS `zoom` and the pointer handlers read the same
// scale. Every menu, the pop-up included, must still open against its anchor
// and lie inside the desktop, and a window must still resize to the pointer.
/**
 * The desktop with the whole interface drawn larger. The person chooses the
 * scale, from 100% to 150%, with the Interface scale pop-up in the Appearance
 * control panel, and everything grows together.
 */
const meta = {
	title: "Desktop/UI Scale",
	component: ClassicyDesktop,
	// An object literal with a `docs` literal: Storybook writes the comment
	// above into `parameters.docs.description`, and a `parameters` or a
	// `docs` that is not a literal is replaced, not merged
	// (StoryMetaParameters.repo.test.ts).
	parameters: { ...desktopParameters, docs: { ...desktopParameters.docs } },
} satisfies Meta<typeof ClassicyDesktop>;

export default meta;
type Story = StoryObj<typeof meta>;

const ScaledScene = () => {
	const appMenu: ClassicyMenuItem[] = useMemo(
		() => [
			{
				id: "storybook.app_file",
				title: "File",
				menuChildren: [
					{ id: "storybook.app_new", title: "New", onClickFunc: fn() },
					{ id: "storybook.app_open", title: "Open…", onClickFunc: fn() },
					{
						id: "storybook.app_recent",
						title: "Open Recent",
						menuChildren: [
							{
								id: "storybook.app_r1",
								title: "Report.txt",
								onClickFunc: fn(),
							},
							{ id: "storybook.app_r2", title: "Notes.txt", onClickFunc: fn() },
						],
					},
					{ id: "storybook.app_close", title: "Close", onClickFunc: fn() },
				],
			},
			{
				id: "storybook.app_edit",
				title: "Edit",
				menuChildren: [
					{ id: "storybook.app_cut", title: "Cut", onClickFunc: fn() },
					{ id: "storybook.app_copy", title: "Copy", onClickFunc: fn() },
				],
			},
		],
		[],
	);
	const options = useMemo(
		() => [
			{ value: "geneva", label: "Geneva" },
			{ value: "chicago", label: "Chicago" },
			{ value: "monaco", label: "Monaco" },
			{ value: "charcoal", label: "Charcoal" },
		],
		[],
	);
	const contextItems: ClassicyMenuItem[] = useMemo(
		() => [
			{ id: "ctx-open", title: "Open", onClickFunc: fn() },
			{ id: "ctx-copy", title: "Copy", onClickFunc: fn() },
		],
		[],
	);
	return (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="scaled"
				appId="storybook.app"
				title="Scaled"
				appMenu={appMenu}
				initialSize={[360, 220]}
				initialPosition={[120, 80]}
			>
				<div style={{ padding: "calc(var(--window-padding-size) * 2)" }}>
					<ClassicyContextualMenuTarget menuItems={contextItems}>
						<p>Right-click me for a contextual menu.</p>
					</ClassicyContextualMenuTarget>
					<ClassicyPopUpMenu
						id="scaled-popup"
						label="Font:"
						labelPosition="left"
						options={options}
						selected="geneva"
						onChangeFunc={fn()}
					/>
				</div>
			</ClassicyWindow>
		</StoryApp>
	);
};

/** The desktop at 150%. */
export const Scaled150: Story = {
	parameters: {
		classicy: { desktop: true, controlStrip: false, uiScale: 1.5 },
	},
	render: () => <ScaledScene />,
};

/**
 * The desktop at 150% under Windows 98, whose windows size from their frame
 * edges (a sizing border) rather than a grow box, so the browser checks can
 * exercise edge resizing at a scale.
 */
export const Scaled150Windows98: Story = {
	parameters: {
		classicy: {
			desktop: true,
			controlStrip: false,
			uiScale: 1.5,
			appearancePackage: "windows98",
		},
	},
	render: () => <ScaledScene />,
};
