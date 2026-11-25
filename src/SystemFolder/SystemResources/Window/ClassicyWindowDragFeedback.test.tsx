// Which feedback a window move and resize show (the layout's
// `window.dragFeedback`): the host's `windowDragFeedback` on the desktop,
// else the active package's, else "live", so a package that declares
// nothing is unchanged. Platinum and System 7 declare "outline".
import "@/__tests__/withPlatinum";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
	registerClassicyAppearancePackage,
	unregisterClassicyAppearancePackage,
} from "@/Appearance/ClassicyAppearancePackageRegistry";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { Classicy } from "@/SystemFolder/SystemResources/Desktop/Classicy";
import {
	ClassicyWindowDragFeedbackContext,
	useClassicyWindowDragFeedback,
} from "@/SystemFolder/SystemResources/Window/ClassicyWindowDragFeedback";

const Probe = () => <p>feedback: {useClassicyWindowDragFeedback()}</p>;
const shown = () => screen.getByText(/^feedback:/).textContent;

const PLAIN = "test-plain-feedback";

describe("useClassicyWindowDragFeedback", () => {
	beforeEach(() => {
		localStorage.clear();
		sessionStorage.clear();
		useAppManager.setState(DefaultAppManagerState, true);
	});
	afterEach(() => {
		cleanup();
		unregisterClassicyAppearancePackage(PLAIN);
	});

	it("is Platinum's outline", () => {
		render(<Probe />);
		expect(shown()).toBe("feedback: outline");
	});

	it("is live under a package that declares nothing", () => {
		registerClassicyAppearancePackage({
			id: PLAIN,
			name: "Plain",
			css: "",
			defaults: {
				...CLASSICY_CORE_DEFAULT_THEME,
				id: `${PLAIN}-default`,
				package: PLAIN,
			},
			layout: CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
		});
		dispatch({
			type: "ClassicyDesktopChangeAppearancePackage",
			packageId: PLAIN,
		});
		render(<Probe />);
		expect(shown()).toBe("feedback: live");
	});

	it("is the host's choice where it makes one", () => {
		render(
			<ClassicyWindowDragFeedbackContext.Provider value="live">
				<Probe />
			</ClassicyWindowDragFeedbackContext.Provider>,
		);
		expect(shown()).toBe("feedback: live");
	});

	it("takes the host's choice from the desktop's (and Classicy's) windowDragFeedback", () => {
		render(
			<Classicy
				startupScreen={false}
				controlStrip={false}
				windowDragFeedback="live"
			>
				<Probe />
			</Classicy>,
		);
		expect(shown()).toBe("feedback: live");
	});
});
