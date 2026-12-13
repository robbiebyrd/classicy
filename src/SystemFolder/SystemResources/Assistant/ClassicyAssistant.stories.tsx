import {
	appearanceHooksParameters,
	ClassicyAppearanceProbe,
} from "@sb/ClassicyAppearanceProbe";
import { desktopParameters, StoryApp } from "@sb/helpers";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { ClassicyIcons } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons";
import { ClassicyAssistant } from "@/SystemFolder/SystemResources/Assistant/ClassicyAssistant";
import { ClassicyCheckbox } from "@/SystemFolder/SystemResources/Checkbox/ClassicyCheckbox";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

/**
 * A paged assistant: a window that walks a person through a task one page at a
 * time. The page's title is at the top, and a pager and up to three buttons
 * are at the bottom. Use it for setup and other step-by-step tasks.
 *
 * A package may page with buttons in place of the pager: Windows 98 draws
 * Back and Next, as its wizards do.
 */
const meta = {
	title: "Dialogs/Assistant",
	component: ClassicyAssistant,
	// Render inside a real ClassicyDesktop so the wrapping ClassicyWindow has
	// the AppManager store and sound providers it needs.
	// An object literal with a `docs` literal: Storybook writes the comment
	// above into `parameters.docs.description`, and a `parameters` or a
	// `docs` that is not a literal is replaced, not merged
	// (StoryMetaParameters.repo.test.ts).
	parameters: { ...desktopParameters, docs: { ...desktopParameters.docs } },
} satisfies Meta<typeof ClassicyAssistant>;

export default meta;
// Every story here draws the component itself in `render` and ignores the
// args, so the stories are typed against the component (every arg optional),
// not `typeof meta`, which would demand its required props as story args.
type Story = StoryObj<typeof ClassicyAssistant>;

/**
 * A compact single-page assistant in a small, non-resizable, untitled window.
 * It has no icons, and with one page both pager arrows are disabled.
 *
 * This is a sizing and geometry reference only. The real "About Balloon Help…"
 * window is `AppleGuideWindow` (Extensions/AppleGuide), opened from the
 * desktop's Help menu.
 */
export const CompactAssistantLayoutReference: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="about-help"
				appId="storybook.app"
				title=""
				initialSize={[420, 220]}
				initialPosition={["center", "center"]}
				resizable={false}
				zoomable={false}
			>
				<ClassicyAssistant
					pages={[
						{
							title: "About Help",
							content: (
								<div>
									<p>The Help menu includes:</p>
									<ul>
										<li>Balloons—to help you identify items on the screen.</li>
										<li>Help—to guide you step-by-step through tasks.</li>
									</ul>
									<p>- End -</p>
								</div>
							),
						},
					]}
				/>
			</ClassicyWindow>
		</StoryApp>
	),
};

/**
 * The full "Mac OS Setup Assistant": a titled document window, a large
 * (`"lg"`) accessory icon overflowing the header, and an assistant-wide
 * Cancel button that the last page replaces with its own Done button. Page
 * with the arrows or, with focus inside, the ← / → keys.
 */
export const SetupAssistant: Story = {
	render: () => <SetupAssistantStory />,
};

/** The `SetupAssistant` story's window, also rendered by `AppearanceHooks`. */
function SetupAssistantStory() {
	return (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="setup"
				appId="storybook.app"
				title="Mac OS Setup Assistant"
				initialSize={[560, 420]}
				initialPosition={["center", "center"]}
				resizable
				zoomable
			>
				<ClassicyAssistant
					buttons={[{ title: "Cancel", onClick: () => {} }]}
					pages={[
						{
							title: "Introduction",
							accessoryIcon:
								ClassicyIcons.applications.setupAssistant.setupAssistant,
							accessoryIconSize: "lg",
							content: (
								<div>
									<p>Welcome to the Mac OS Setup Assistant!</p>
									<p>
										Based on your answers to a few questions, this assistant
										makes some basic settings on your computer and sets it up so
										that you can print documents and share files over a local
										network.
									</p>
									<p>
										This assistant starts with some questions about yourself,
										where you are, and how you plan to use your computer.
									</p>
									<p>Click the right arrow to continue.</p>
								</div>
							),
						},
						{
							title: "Regional Preferences",
							accessoryIcon:
								ClassicyIcons.applications.setupAssistant.setupAssistant,
							accessoryIconSize: "lg",
							content: <p>Choose your keyboard layout and time zone here.</p>,
						},
						{
							title: "Conclusion",
							accessoryIcon:
								ClassicyIcons.applications.setupAssistant.setupAssistant,
							accessoryIconSize: "lg",
							content: <p>You're all set. Click Done to finish.</p>,
							buttons: [{ title: "Done", onClick: () => {} }],
						},
					]}
				/>
			</ClassicyWindow>
		</StoryApp>
	);
}

const GatedAssistant = () => {
	const [page, setPage] = useState(0);
	const [agreed, setAgreed] = useState(false);
	return (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="gated"
				appId="storybook.app"
				title={`Installer — step ${page + 1} of 2`}
				initialSize={[440, 260]}
				initialPosition={["center", "center"]}
			>
				<ClassicyAssistant
					page={page}
					onPageChange={setPage}
					pages={[
						{
							title: "License",
							content: (
								<ClassicyCheckbox
									id="assistant-agree"
									label="I agree to the license"
									checked={agreed}
									onClickFunc={setAgreed}
								/>
							),
							canAdvance: () => agreed,
						},
						{
							title: "Install",
							content: <p>Ready to install.</p>,
						},
					]}
				/>
			</ClassicyWindow>
		</StoryApp>
	);
};

/**
 * Controlled paging with a gate: the parent owns `page` through `onPageChange`
 * (here echoed in the window title). The first page's `canAdvance` refuses to
 * move on, and plays the error sound, until the checkbox is ticked.
 */
export const ControlledWithGate: Story = {
	render: () => <GatedAssistant />,
};

/**
 * The Appearance Package hook surface, under the Storybook probe package:
 * every root `decorate()` reaches is outlined (green while pressed), and every
 * event the component emits is logged in the Actions panel.
 *
 * Uses the paged `SetupAssistant`: the single-page layout reference has no
 * page to change to.
 *
 * It renders a fixed tree and takes no args.
 */
export const AppearanceHooks: StoryObj<Record<string, never>> = {
	render: () => (
		<ClassicyAppearanceProbe>
			<SetupAssistantStory />
		</ClassicyAppearanceProbe>
	),
	parameters: appearanceHooksParameters("600px"),
};
