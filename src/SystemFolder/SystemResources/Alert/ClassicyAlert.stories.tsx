import {
	appearanceHooksParameters,
	ClassicyAppearanceProbe,
} from "@sb/ClassicyAppearanceProbe";
import { desktopParameters, StoryApp } from "@sb/helpers";
import { mirroredParameters } from "@sb/mirrored";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { fn } from "storybook/test";
import type { ClassicyMenuItem } from "../Menu/ClassicyMenu";
import { ClassicyWindow } from "../Window/ClassicyWindow";
import { ClassicyAlert } from "./ClassicyAlert";

/**
 * An alert box: a message the person must answer before going on, with an icon
 * that says how serious it is (note, caution or stop) and up to four buttons.
 * Use it to report a problem, or to confirm an action that cannot be undone.
 *
 * Name the default button for what it does ("Empty Trash"), and make the safe
 * choice the default when data could be lost.
 */
const meta = {
	title: "Dialogs/Alert",
	component: ClassicyAlert,
	// An object literal with a `docs` literal: Storybook writes the comment
	// above into `parameters.docs.description`, and a `parameters` or a
	// `docs` that is not a literal is replaced, not merged
	// (StoryMetaParameters.repo.test.ts).
	parameters: { ...desktopParameters, docs: { ...desktopParameters.docs } },
} satisfies Meta<typeof ClassicyAlert>;

export default meta;
// Every story here draws the component itself in `render` and ignores the
// args, so the stories are typed against the component (every arg optional),
// not `typeof meta`, which would demand its required props as story args.
type Story = StoryObj<typeof ClassicyAlert>;

/**
 * A `note` alert with no `buttons` prop: the note icon and the generated single
 * OK button. Use a note to report something the user should know but need not
 * decide on.
 */
export const Note: Story = {
	render: () => <NoteAlertStory />,
};

/** The `Note` story's alert, also rendered by `AppearanceHooks`. */
function NoteAlertStory() {
	return (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyAlert
				id="alert-note"
				appId="storybook.app"
				alertType="note"
				label="The document has been saved."
				message="Your changes to “Untitled” were written to disk successfully."
				onClose={fn()}
			/>
		</StoryApp>
	);
}

/**
 * A `caution` alert with explicit buttons: Cancel (`role: "cancel"`, fired by
 * Escape / Command-period) and a specific verb as the default (fired by
 * Return). HIG: name the action ("Empty Trash"), not "OK".
 */
export const Caution: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyAlert
				id="alert-caution"
				appId="storybook.app"
				alertType="caution"
				label="Are you sure you want to empty the Trash?"
				message="It contains 3 items. This action cannot be undone."
				buttons={[
					{ id: "cancel", label: "Cancel", role: "cancel", onClick: fn() },
					{ id: "ok", label: "Empty Trash", role: "default", onClick: fn() },
				]}
				onClose={fn()}
			/>
		</StoryApp>
	),
};

/**
 * A caution that risks data loss: `defaultButtonId` makes the safe choice
 * (Cancel) the default button, so a reflexive Return cannot destroy work
 * (HIGOS8 p.60).
 */
export const CautionDataLoss: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyAlert
				id="alert-dataloss"
				appId="storybook.app"
				alertType="caution"
				label="Discard unsaved changes?"
				message="If you don’t save, your changes will be lost."
				defaultButtonId="cancel"
				buttons={[
					{ id: "cancel", label: "Cancel", role: "cancel", onClick: fn() },
					{ id: "discard", label: "Discard", onClick: fn() },
				]}
				onClose={fn()}
			/>
		</StoryApp>
	),
};

/**
 * A `stop` alert: the stop icon and a single OK button, for a problem that
 * prevented the action. Explain what happened and, where possible, what to do.
 */
export const Stop: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyAlert
				id="alert-stop"
				appId="storybook.app"
				alertType="stop"
				label="The application “Simple Text” could not be opened."
				message="There is not enough memory available to open this application."
				onClose={fn()}
			/>
		</StoryApp>
	),
};

/**
 * The four-button maximum: a `help`-role button (drawn as `ClassicyHelpButton`
 * at the far left), an optional third action, Cancel and the default. A `"?"`
 * label becomes the accessible name "Help".
 */
export const WithHelpButton: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyAlert
				id="alert-help"
				appId="storybook.app"
				alertType="caution"
				label="Save changes before closing?"
				message="Your document contains unsaved changes."
				buttons={[
					{ id: "help", label: "?", role: "help", onClick: fn() },
					{ id: "dontsave", label: "Don’t Save", onClick: fn() },
					{ id: "cancel", label: "Cancel", role: "cancel", onClick: fn() },
					{ id: "save", label: "Save", role: "default", onClick: fn() },
				]}
				onClose={fn()}
			/>
		</StoryApp>
	),
};

/**
 * The movable variant (`movable`): a draggable window whose title bar carries
 * the red highlight and shows `title`, where the fixed alert has no title bar
 * (HIGOS8 p.57). Both draw the red frame of HIGOS8 pp.61-64, Figures 3-4 to
 * 3-8, around their contents (under Platinum). It plays the alert sound
 * itself on open.
 */
export const Movable: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyAlert
				id="alert-movable"
				appId="storybook.app"
				alertType="caution"
				movable={true}
				title="Replace File"
				label="A file named “Report” already exists."
				message="Do you want to replace it with the one you are moving?"
				buttons={[
					{ id: "cancel", label: "Cancel", role: "cancel", onClick: fn() },
					{ id: "replace", label: "Replace", role: "default", onClick: fn() },
				]}
				onClose={fn()}
			/>
		</StoryApp>
	),
};

/**
 * A movable `note` alert: the same red title-bar highlight as every movable
 * alert box (HIGOS8 p.61); only the icon tells the types apart.
 */
export const MovableNote: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyAlert
				id="alert-movable-note"
				appId="storybook.app"
				alertType="note"
				movable={true}
				label="The document has been printed."
				buttons={[{ id: "ok", label: "OK", role: "default", onClick: fn() }]}
				onClose={fn()}
			/>
		</StoryApp>
	),
};

/** A movable `stop` alert: the same frame, with the stop icon. */
export const MovableStop: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyAlert
				id="alert-movable-stop"
				appId="storybook.app"
				alertType="stop"
				movable={true}
				label="The file could not be saved, because the disk is full."
				buttons={[{ id: "ok", label: "OK", role: "default", onClick: fn() }]}
				onClose={fn()}
			/>
		</StoryApp>
	),
};

/**
 * `dialogBox`: an alert in a movable modal dialog box's frame, the plain
 * title bar (HIGOS8 p.59), as Mac OS 8.1's SimpleText asks "Save changes…".
 */
export const MovableDialogBox: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyAlert
				id="alert-movable-dialog-box"
				appId="storybook.app"
				alertType="caution"
				movable={true}
				dialogBox={true}
				label="Save changes to the document “untitled” before closing?"
				buttons={[
					{ id: "dont-save", label: "Don’t Save", onClick: fn() },
					{ id: "cancel", label: "Cancel", role: "cancel", onClick: fn() },
					{ id: "save", label: "Save", role: "default", onClick: fn() },
				]}
				onClose={fn()}
			/>
		</StoryApp>
	),
};

/**
 * A `caution` alert with no `buttons` prop: the generated Cancel + Continue
 * pair, with Continue as the default. Pass `buttons` to name the action
 * instead, as the Caution story does.
 */
export const CautionDefaultButtons: Story = {
	render: () => (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyAlert
				id="alert-caution-defaults"
				appId="storybook.app"
				alertType="caution"
				label="The disk is almost full."
				message="Continuing may leave too little space to save your work."
				onClose={fn()}
			/>
		</StoryApp>
	),
};

/**
 * The Appearance Package hook surface, under the Storybook probe package:
 * every root `decorate()` reaches is outlined (green while pressed), and every
 * event the component emits is logged in the Actions panel.
 *
 * It renders a fixed tree and takes no args.
 */
export const AppearanceHooks: StoryObj<Record<string, never>> = {
	render: () => (
		<ClassicyAppearanceProbe>
			<NoteAlertStory />
		</ClassicyAppearanceProbe>
	),
	parameters: appearanceHooksParameters("600px"),
};

/**
 * `Caution` under the Storybook-only `mirrored` Appearance Package: the icon
 * on the right of the message and the default button leftmost, by CSS alone
 * (`flex-direction: row-reverse` on the top row and the button row). Return
 * and Escape still pick the same buttons.
 */
export const Mirrored: Story = {
	...Caution,
	parameters: mirroredParameters,
};

const WINDOW_BAR_MENU: ClassicyMenuItem[] = [
	{
		id: "alert_story_file",
		title: "File",
		menuChildren: [
			{ id: "alert_story_new", title: "New", keyboardShortcut: "⌥N" },
			{ id: "alert_story_close", title: "Close", keyboardShortcut: "⌥W" },
		],
	},
	{
		id: "alert_story_edit",
		title: "Edit",
		menuChildren: [{ id: "alert_story_clear", title: "Clear" }],
	},
];

/** The `MirroredOverWindowMenuBar` story: a window with menus, under an alert. */
function AlertOverWindowMenuBarStory() {
	const [open, setOpen] = useState(true);
	return (
		<StoryApp id="storybook.app" name="Storybook">
			<ClassicyWindow
				id="alert-story-window"
				appId="storybook.app"
				title="Untitled"
				appMenu={WINDOW_BAR_MENU}
				initialSize={[320, 140]}
				initialPosition={[40, 320]}
			>
				<p>Its menu bar is dimmed while the alert is up.</p>
			</ClassicyWindow>
			{open && (
				<ClassicyAlert
					id="alert-over-window-bar"
					appId="storybook.app"
					alertType="note"
					label="The document has been saved."
					onClose={() => setOpen(false)}
				/>
			)}
		</StoryApp>
	);
}

/**
 * An alert over a window that draws its own menu bar: the `mirrored`
 * package's `menuBar.placement` is `"window"`. While the alert is up the
 * window's titles are dimmed and the bar never takes the keyboard from the
 * alert, as Mac OS 8.1's menus never do: Return still answers it, and OK
 * closes it here, which undims the bar.
 */
export const MirroredOverWindowMenuBar: Story = {
	render: () => <AlertOverWindowMenuBarStory />,
	parameters: mirroredParameters,
};
