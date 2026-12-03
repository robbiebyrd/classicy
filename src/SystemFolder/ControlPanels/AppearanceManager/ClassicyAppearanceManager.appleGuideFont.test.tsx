// The core registers no Appearance Package: these tests draw Platinum.
import "@/__tests__/withPlatinum";
import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import {
	type ClassicyTheme,
	getTheme,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { APPEARANCE_MANAGER_APP_ID } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManagerManifest";
import {
	CLASSICY_CUSTOM_THEME_ID,
	CLASSICY_CUSTOM_THEME_NAME,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyCustomTheme";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";

// rulings-serif-r2 findings 3 and 6: the Appearance Manager's own wiring of
// the Fonts tab's Apple Guide Font row (the family the guide draws in,
// `classicyThemeAppleGuideBody`, and the guide's body size,
// `appleGuide.bodyFontSize`), rendered through the real store and desktop,
// not the hook's test host.

const appearance = () => useAppManager.getState().System.Manager.Appearance;

const SCHOOLBOOK = "Classicy Schoolbook 12";

// A Platinum custom theme forked before Platinum named its guide face:
// saved whole, without `typography.appleGuideBody`.
const customWithoutGuide = (): ClassicyTheme => {
	const theme = structuredClone(getTheme("default"));
	delete theme.typography.appleGuideBody;
	return {
		...theme,
		id: CLASSICY_CUSTOM_THEME_ID,
		name: CLASSICY_CUSTOM_THEME_NAME,
	};
};

const openFontsTab = async () => {
	render(
		<ClassicyAppManagerProvider>
			<ClassicyDesktop controlStrip={false} />
		</ClassicyAppManagerProvider>,
	);
	await waitFor(() => {
		expect(
			useAppManager.getState().System.Manager.Applications.apps[
				APPEARANCE_MANAGER_APP_ID
			],
		).toBeDefined();
	});
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: {
				id: APPEARANCE_MANAGER_APP_ID,
				name: "Appearance Manager",
				icon: "",
			},
		});
	});
	const win = await screen.findByRole("application", {
		name: "Appearance Manager",
	});
	// ClassicyTabs selects on mouse-up (press/release), not click.
	const tab = within(win).getByRole("tab", { name: "Fonts" });
	fireEvent.mouseDown(tab);
	fireEvent.mouseUp(tab);
	const panel = within(win).getByRole("tabpanel");
	await within(panel).findByText("Apple Guide Font");
	return panel;
};

// The row's pop-up: the combobox in the row labeled "Apple Guide Font".
const guideMenu = (panel: HTMLElement) => {
	const row = within(panel)
		.getByText("Apple Guide Font")
		.closest(".classicyAppearanceManagerFontsRow") as HTMLElement;
	return within(row).getByRole("combobox");
};

// Whole-desktop integration tests (see the Colors tab's test for why they
// get more than vitest's 5 s default).
const INTEGRATION_TIMEOUT_MS = 15_000;

describe("Appearance Manager — the Apple Guide Font row", {
	timeout: INTEGRATION_TIMEOUT_MS,
}, () => {
	beforeEach(() => {
		localStorage.clear();
		sessionStorage.clear();
		useAppManager.setState(
			JSON.parse(
				JSON.stringify(DefaultAppManagerState),
			) as typeof DefaultAppManagerState,
			true,
		);
	});

	// The guide's body size reaches the row: without it the strike would not
	// be offered and the row would read "Custom".
	it("reads Classicy Schoolbook 12 for a built-in Platinum theme", async () => {
		act(() => {
			useAppManager.setState((state) => {
				const next = structuredClone(state);
				next.System.Manager.Appearance.activeTheme = getTheme("default");
				return next;
			}, true);
		});
		expect(appearance().activeTheme.typography.appleGuideBody).toBe(
			`"${SCHOOLBOOK}", serif`,
		);
		const panel = await openFontsTab();
		expect(guideMenu(panel)).toHaveTextContent(SCHOOLBOOK);
		expect(guideMenu(panel)).not.toHaveTextContent("Custom");
	});

	it("shows the face a Platinum custom theme without the field draws in, and changes it", async () => {
		const custom = customWithoutGuide();
		act(() => {
			useAppManager.setState((state) => {
				const next = structuredClone(state);
				const manager = next.System.Manager.Appearance;
				manager.customThemes = [custom];
				manager.activeTheme = custom;
				return next;
			}, true);
		});
		expect(appearance().activeTheme.typography).not.toHaveProperty(
			"appleGuideBody",
		);
		const panel = await openFontsTab();
		const menu = guideMenu(panel);
		expect(menu).toHaveTextContent(SCHOOLBOOK);
		await userEvent.click(menu);
		const offered = screen
			.getAllByRole("option")
			.map((option) => option.textContent);
		expect(offered).toContain(SCHOOLBOOK);
		await userEvent.click(screen.getByRole("option", { name: "Geneva" }));
		expect(appearance().activeTheme.id).toBe(CLASSICY_CUSTOM_THEME_ID);
		expect(appearance().activeTheme.typography.appleGuideBody).toMatch(
			/Geneva/,
		);
		expect(guideMenu(panel)).toHaveTextContent("Geneva");
	});
});
