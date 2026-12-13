import { desktopParameters } from "@sb/helpers";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { resolveClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { ClassicyMenuBarExtension } from "./ClassicyMenuBarExtension";

/**
 * An item at the right-hand side of the menu bar, beside the clock: the place
 * for an app's status icon or account menu. Render it anywhere inside the
 * desktop.
 *
 * Under a package with a taskbar, such as Windows 98, the item is an icon in
 * the taskbar's status area.
 */
const meta = {
	title: "Desktop/MenuBar/Extension",
	component: ClassicyMenuBarExtension,
} satisfies Meta<typeof ClassicyMenuBarExtension>;

export default meta;
// Every story here draws the component itself in `render` and ignores the
// args, so the stories are typed against the component (every arg optional),
// not `typeof meta`, which would demand its required props as story args.
type Story = StoryObj<typeof ClassicyMenuBarExtension>;

// The component portals into #classicyDesktopMenuExtensions and its dropdown
// into #classicyDesktop, so the story provides both, plus a black bar strip.

/**
 * An icon item with a dropdown menu, in a stand-in menu bar strip (the story
 * supplies the `#classicyDesktopMenuExtensions` region and `#classicyDesktop`
 * the component portals into). Click the icon to drop the menu below it.
 */
export const UserMenu: Story = {
	render: () => (
		<div id="classicyDesktop" style={{ position: "relative", minHeight: 200 }}>
			<div
				style={{
					background: "var(--color-black)",
					height: "var(--window-control-size)",
					display: "flex",
					justifyContent: "flex-end",
				}}
			>
				<ul
					id="classicyDesktopMenuExtensions"
					className="classicyDesktopMenuExtensions"
					style={{ display: "flex", margin: 0, padding: 0, listStyle: "none" }}
				/>
			</div>
			<ClassicyMenuBarExtension
				id="user"
				order={10}
				icon={resolveClassicyAsset("icons", "system.network.userDirectory")}
				title="Account"
				menuItems={[
					{ id: "account", title: "Account…", onClickFunc: () => {} },
					{ id: "logout", title: "Log Out…", onClickFunc: () => {} },
				]}
			/>
		</div>
	),
};

/**
 * On a real desktop, the item lands in the menu bar to the left of the clock.
 * Here it shows custom `children` in place of an icon and has no menu, so a
 * click only calls `onClick`.
 */
export const OnDesktop: Story = {
	parameters: desktopParameters,
	render: () => (
		<ClassicyMenuBarExtension id="status" title="Status" onClick={fn()}>
			<span style={{ padding: "0 4px" }}>Online</span>
		</ClassicyMenuBarExtension>
	),
};
