// The desktop's root says which scroll arrow layout is drawn: a class for a
// pair at each end, from the person's choice and the package's
// `scrollBar.arrows`, beside the older one Smart Scrolling sets.
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ClassicyScrollArrows } from "@/Appearance/ClassicyAppearanceDefaults";
import {
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
// Registers Platinum's sound pack, which the default theme names.
import "../../../../packages/appearance/platinum/src/assets/sounds/platinum";
import { getTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { resolveClassicyScrollArrows } from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows";

const PACKAGE = "test-desktop-scroll-arrows";

const register = (arrows: ClassicyScrollArrows[]) =>
	registerClassicyAppearancePackage({
		id: PACKAGE,
		name: "Desktop Scroll Arrows",
		css: "",
		defaults: {
			...getTheme("default"),
			id: `${PACKAGE}-default`,
			package: PACKAGE,
		},
		layout: { ...CLASSICY_DEFAULT_APPEARANCE_LAYOUT, scrollBar: { arrows } },
	});

const renderDesktop = () =>
	render(
		<ClassicyAppManagerProvider>
			<ClassicyDesktop startupScreen={false} />
		</ClassicyAppManagerProvider>,
	).container;

const classesOf = (container: HTMLElement) =>
	[...(container.querySelector(".classicyDesktop") as HTMLElement).classList]
		.filter((name) => name.endsWith("Arrows"))
		.sort();

// The arrow classes of the desktop's root, under a choice stored as the
// Appearance control panel stores one.
const arrowClasses = (choice: ClassicyScrollArrows) => {
	const container = renderDesktop();
	act(() =>
		dispatch({ type: "ClassicyDesktopSetScrollArrows", arrows: choice }),
	);
	expect(useAppManager.getState().System.Manager.Appearance.scrollArrows).toBe(
		choice,
	);
	return classesOf(container);
};

// A state another version wrote, arriving while the desktop is drawn.
const arrive = (appearance: {
	scrollArrows?: ClassicyScrollArrows;
	smartScrolling?: boolean;
}) =>
	act(() =>
		useAppManager.setState((s) => ({
			System: {
				...s.System,
				Manager: {
					...s.System.Manager,
					Appearance: { ...s.System.Manager.Appearance, ...appearance },
				},
			},
		})),
	);

describe("ClassicyDesktop scroll arrow classes", () => {
	beforeEach(() => {
		localStorage.clear();
		sessionStorage.clear();
		resetClassicyAppearancePackagesForTests();
		useAppManager.setState(DefaultAppManagerState, true);
	});
	afterEach(() => {
		resetClassicyAppearancePackagesForTests();
		useAppManager.setState(DefaultAppManagerState, true);
	});

	it("marks the desktop when a pair is drawn at each end", () => {
		register(["single", "double"]);
		expect(arrowClasses("double")).toEqual(["classicyDesktopDoubleArrows"]);
	});

	it("does not mark it when the package does not draw the pair", () => {
		register(["together", "single"]);
		expect(arrowClasses("double")).toEqual([]);
	});

	it("keeps the split class from Smart Scrolling", () => {
		register(["single", "double"]);
		expect(arrowClasses("single")).toEqual(["classicyDesktopSplitArrows"]);
	});

	// The layout the Themes tab names (`resolveClassicyScrollArrows`) is the
	// one the root's classes draw, whichever of the two fields is behind.
	it("draws the layout the Themes tab names when the two fields disagree", () => {
		const arrows: ClassicyScrollArrows[] = ["together", "single", "double"];
		register(arrows);
		const container = renderDesktop();
		const CLASSES: Record<ClassicyScrollArrows, string[]> = {
			together: [],
			single: ["classicyDesktopSplitArrows"],
			double: ["classicyDesktopDoubleArrows"],
		};
		for (const scrollArrows of arrows) {
			for (const smartScrolling of [true, false, undefined]) {
				arrive({ scrollArrows, smartScrolling });
				const named = resolveClassicyScrollArrows(
					useAppManager.getState().System.Manager.Appearance,
					{ scrollBar: { arrows } },
				);
				expect(
					classesOf(container),
					`${scrollArrows}, ${smartScrolling}`,
				).toEqual(CLASSES[named]);
			}
		}
	});
});
