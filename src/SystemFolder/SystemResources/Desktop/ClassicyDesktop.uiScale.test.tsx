// The whole-interface scale (#365): the desktop root is drawn at the chosen
// `zoom`. The core registers no Appearance Package: these tests draw Platinum.
import "@/__tests__/withPlatinum";
import { cleanup, render } from "@testing-library/react";
import { produce } from "immer";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { classicyActiveUiScale } from "@/SystemFolder/SystemResources/Desktop/ClassicyUiScale";

const setScale = (uiScale: number) =>
	useAppManager.setState(
		produce(DefaultAppManagerState, (d) => {
			d.System.Manager.Desktop.uiScale = uiScale;
		}),
		true,
	);

const desktopEl = () =>
	document.getElementById("classicyDesktop") as HTMLElement;

describe("classicyActiveUiScale (#365)", () => {
	beforeEach(() => useAppManager.setState(DefaultAppManagerState, true));
	it("reads the active scale, defaulting to 1", () => {
		expect(classicyActiveUiScale()).toBe(1);
		setScale(1.5);
		expect(classicyActiveUiScale()).toBe(1.5);
	});
});

describe("ClassicyDesktop — interface scale (#365)", () => {
	beforeEach(() => {
		localStorage.clear();
		useAppManager.setState(DefaultAppManagerState, true);
	});
	afterEach(() => cleanup());

	it("draws the desktop root at the chosen zoom and publishes the scale var", () => {
		setScale(1.5);
		render(
			<ClassicyAppManagerProvider>
				<ClassicyDesktop startupScreen={false} controlStrip={false} />
			</ClassicyAppManagerProvider>,
		);
		const el = desktopEl();
		expect(el.style.zoom).toBe("1.5");
		expect(el.style.getPropertyValue("--classicy-ui-scale")).toBe("1.5");
	});

	it("adds no zoom at life size (1)", () => {
		render(
			<ClassicyAppManagerProvider>
				<ClassicyDesktop startupScreen={false} controlStrip={false} />
			</ClassicyAppManagerProvider>,
		);
		const el = desktopEl();
		expect(el.style.zoom).toBe("");
		expect(el.style.getPropertyValue("--classicy-ui-scale")).toBe("1");
	});
});
