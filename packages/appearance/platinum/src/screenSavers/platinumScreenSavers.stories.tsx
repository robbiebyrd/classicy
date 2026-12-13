// Platinum's savers (plan 0016-vbq §2.1), drawn in a box. Storybook's
// preview imports Platinum, which registers them; the stories keep their
// "Extensions/ScreenSaver" ids.
import {
	type ClassicyScreenSaverConfig,
	getClassicyScreenSaver,
	listClassicyScreenSavers,
	resolveScreenSaverConfig,
} from "@classicy/classicy";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { FC } from "react";
// Registers the savers in this story's own module graph too.
import "./platinumScreenSavers";

type ScreenSaverPreviewProps = {
	/** Id of a registered saver (e.g. `"flying-toasters"`). */
	saverId: string;
	/**
	 * Saved option values, merged over the saver's defaults and validated
	 * against its `configSchema` exactly as the overlay does.
	 */
	config?: ClassicyScreenSaverConfig;
};

/**
 * Renders one registered saver in a fixed 480 × 300 box instead of the full
 * viewport. Savers draw with `position: absolute; inset: 0`, so they fill
 * any positioned container.
 */
const ScreenSaverPreview: FC<ScreenSaverPreviewProps> = ({
	saverId,
	config,
}) => {
	const saver = getClassicyScreenSaver(saverId);
	if (!saver) return <p>No screen saver is registered as “{saverId}”.</p>;
	const Saver = saver.component;
	return (
		<div
			role="presentation"
			style={{
				position: "relative",
				width: 480,
				height: 300,
				overflow: "hidden",
				// Transparent savers reveal what is underneath; stand in for the
				// desktop with the theme's desktop color.
				background: saver.transparentBackground
					? "var(--desktop-background-color, #6666cc)"
					: "var(--color-black, #000)",
			}}
		>
			<Saver config={resolveScreenSaverConfig(saver, config)} />
		</div>
	);
};

/**
 * The screen saver: after a few minutes without input it covers the desktop
 * with a moving picture, and any key or click wakes it. The person picks a
 * saver, the delay and its options in the Screen Saver control panel, and the
 * Control Strip module offers Sleep Now and an on/off switch. These stories
 * show the savers Platinum ships, in a box in place of the full-screen
 * overlay.
 *
 * `ScreenSaver.app` is an extension `ClassicyDesktop` mounts automatically. It
 * starts after `timeoutMinutes` (default 5) of real-world inactivity (wall
 * clock, independent of the Date & Time virtual clock), and the waking
 * keystroke or click is swallowed. Apps can dispatch
 * `ClassicyAppScreenSaverActivate`, `…SetSaver { saverId }`, `…SetTimeout {
 * minutes }`, `…SetEnabled { enabled }` and `…SetConfig { saverId, config }`.
 *
 * Savers are plain components registered at module scope with
 * `registerClassicyScreenSaver({ id, name, component, configSchema?,
 * defaultConfig?, configComponent?, transparentBackground? })`; re-registering
 * an id replaces it. The savers here are ported from
 * bryanbraun/after-dark-css. The real overlay also pauses animation for
 * reduced-motion users.
 */
const meta = {
	title: "Extensions/ScreenSaver",
	component: ScreenSaverPreview,
	argTypes: {
		saverId: {
			control: "select",
			options: listClassicyScreenSavers().map((saver) => saver.id),
		},
	},
} satisfies Meta<typeof ScreenSaverPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The default saver (`bouncing-ball`). Its `balls` option (1–12, default 3)
 * is edited through a custom `configComponent`: the reference example for
 * saver authors.
 */
export const BouncingBall: Story = {
	args: { saverId: "bouncing-ball", config: { balls: 5 } },
};

/**
 * After Dark's best-known saver. `toasters` (1–37) and `toast` (0–12) come
 * from its zod `configSchema`, so the control panel derives the options form.
 */
export const FlyingToasters: Story = {
	args: { saverId: "flying-toasters", config: { toasters: 12, toast: 6 } },
};

/** An aquarium of sprite fish over a sea floor; `fish` sets how many (1–16). */
export const Fish: Story = {
	args: { saverId: "fish" },
};

/**
 * A marquee crawling across the screen. `text` and `speedSeconds` are a
 * string and a number in the schema, so the derived form shows an input and
 * a spinner.
 */
export const Messages: Story = {
	args: {
		saverId: "messages",
		config: { text: "BACK IN FIVE MINUTES", speedSeconds: 8 },
	},
};

/** A starfield flying toward the viewer; `layers` (3–9) sets the density. */
export const Warp: Story = {
	args: { saverId: "warp" },
};

/**
 * A `transparentBackground` saver: the overlay skips its black fill so the
 * live desktop shows through the moving spotlight. Here a flat color stands
 * in for the desktop.
 */
export const Spotlight: Story = {
	args: { saverId: "spotlight" },
};
