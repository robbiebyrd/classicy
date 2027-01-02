import { desktopParameters, StoryApp } from "@sb/helpers";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { ClassicyIcons } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons";
import { useAppManagerDispatch } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyWindow } from "./ClassicyWindow";

/**
 * A pop-up window: a window docked to the desktop's bottom edge, with a tab in
 * place of its title bar (`windowType="popup"`). A click on the tab opens it
 * and a click again closes it to the tab, and it closes by itself when another
 * window comes forward. Use it for a window a person opens often and wants out
 * of the way.
 *
 * An Appearance Package draws pop-up windows when its layout says
 * `window.popup`, as Platinum's does. Under a package that does not, the same
 * window is a document window.
 */
const meta = {
	title: "Desktop/Pop-up Window",
	component: ClassicyWindow,
	// A literal with a `docs` literal (StoryMetaParameters.repo.test.ts).
	parameters: { ...desktopParameters, docs: { ...desktopParameters.docs } },
} satisfies Meta<typeof ClassicyWindow>;

export default meta;
type Story = StoryObj<typeof ClassicyWindow>;

const DISK = ClassicyIcons.system.drives.disk as string;

/** Closes the window beside it to its tab, once, after it has opened. */
const StartClosed = ({ windowId }: { windowId: string }) => {
	const dispatch = useAppManagerDispatch();
	useEffect(() => {
		dispatch({
			type: "ClassicyWindowCollapse",
			window: { id: windowId },
			app: { id: "storybook.app" },
		});
	}, [dispatch, windowId]);
	return null;
};

/**
 * An open pop-up window, its tab on its top edge. Drag a handle in either top
 * corner to size it; drag the tab up or down to move its top.
 *
 * Under Platinum it has a thin frame, no title bar and no boxes. Under a
 * package without `window.popup` it is a document window.
 */
export const Open: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="popup"
				appId="storybook.app"
				title="Macintosh HD"
				icon={DISK}
				windowType="popup"
				header={<span>3 items, 1.2 GB available</span>}
				initialSize={[406, 240]}
				initialPosition={[200, 120]}
			>
				<p style={{ padding: "1em" }}>Click the tab to close this window.</p>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * A closed pop-up window: its tab alone, on the desktop's bottom edge. Click
 * the tab to open the window, or drag it along the edge.
 *
 * Under a package without `window.popup` it is a collapsed document window:
 * its title bar alone (System 7, for example) or, where the package's
 * `window.collapse` is `"minimize"`, no window at all but its button on the
 * taskbar (Windows 98, for example).
 */
export const Closed: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="popup-closed"
				appId="storybook.app"
				title="Macintosh HD"
				icon={DISK}
				windowType="popup"
				header={<span>3 items, 1.2 GB available</span>}
				initialSize={[406, 240]}
				initialPosition={[200, 120]}
			>
				<p style={{ padding: "1em" }}>Click the tab to close this window.</p>
			</ClassicyWindow>
			<StartClosed windowId="popup-closed" />
		</StoryApp>
	),
};

/**
 * A window a person can free and dock. Drag its tab up until the whole window
 * shows and it comes off the edge as a document window; drag that window's
 * title bar to the bottom of the desktop and it docks again, closed.
 *
 * The app keeps the kind in its own state and changes it when the window asks
 * (`onPopupChange`). Under a package without `window.popup` it is a document
 * window that never docks.
 */
export const FreeAndDock: Story = {
	render: () => <FreeAndDockStory />,
};

function FreeAndDockStory() {
	const [popup, setPopup] = useState(true);
	return (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="popup-free"
				appId="storybook.app"
				title="Applications"
				icon={ClassicyIcons.system.folders.directory as string}
				windowType={popup ? "popup" : "document"}
				onPopupChange={setPopup}
				header={<span>5 items, 1.2 GB available</span>}
				initialSize={[360, 200]}
				initialPosition={[200, 90]}
			>
				<p style={{ padding: "1em" }}>
					{popup
						? "Drag the tab up to free this window."
						: "Drag the title bar to the bottom of the desktop to dock this window."}
				</p>
			</ClassicyWindow>
		</StoryApp>
	);
}
