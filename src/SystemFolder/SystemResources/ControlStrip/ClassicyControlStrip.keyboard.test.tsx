// The Control Strip never has the keyboard (Mac OS 8.1: Note Pad kept its
// insertion point after its Sound module was held, its slider up, and let
// go off it; the window-core review): a press on a module, the tab, a
// scroll arrow or the collapse box moves no DOM focus, and when a module's
// pop-up closes the active window takes its focus back. Against the real
// store and components, with `user-event`, which moves the focus on a press
// as a browser does unless its default is prevented.
import path from "node:path";
import { act } from "@testing-library/react";
import * as sass from "sass";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dispatchAnimationEnd } from "@/__tests__/animationEnd";
import { render, screen, userEvent, waitFor } from "@/__tests__/test-utils";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import { ClassicyContextualMenuProvider } from "@/SystemFolder/SystemResources/ContextualMenu/ClassicyContextualMenuProvider";
import { ClassicyControlStrip } from "@/SystemFolder/SystemResources/ControlStrip/ClassicyControlStrip";
import {
	CLASSICY_CONTROL_STRIP_MODULE_IDS,
	registerClassicyControlStripModule,
	unregisterClassicyControlStripModule,
} from "@/SystemFolder/SystemResources/ControlStrip/ClassicyControlStripRegistry";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import { classicyCssRules } from "../../../../bin/classicyCssCascade";

const NOTES = "Notes.app";
const chosen = vi.fn();

let desktop: HTMLElement;
beforeEach(() => {
	localStorage.clear();
	chosen.mockClear();
	useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	(document.activeElement as HTMLElement | null)?.blur?.();
	desktop = document.createElement("div");
	desktop.id = "classicyDesktop";
	desktop.className = "classicyDesktop";
	desktop.tabIndex = -1;
	document.body.append(desktop);
	registerClassicyControlStripModule({
		id: "test-sharing",
		label: "File Sharing",
		icon: "sharing.png",
		menuItems: [
			{ id: "test-sharing-go", title: "Share Now", onClickFunc: chosen },
		],
	});
	registerClassicyControlStripModule({
		id: "test-level",
		label: "Level",
		icon: "level.png",
		content: () => <p>A level</p>,
	});
	// A host module whose pop-up holds its own controls.
	registerClassicyControlStripModule({
		id: "test-panel",
		label: "Panel",
		icon: "panel.png",
		content: () => (
			<div>
				<button type="button">Apply</button>
				<input aria-label="Amount" />
			</div>
		),
	});
});
afterEach(() => {
	unregisterClassicyControlStripModule("test-sharing");
	unregisterClassicyControlStripModule("test-level");
	unregisterClassicyControlStripModule("test-panel");
	desktop.remove();
	vi.restoreAllMocks();
});

const mount = async () => {
	const user = userEvent.setup({ delay: null });
	render(
		<ClassicyContextualMenuProvider>
			<ClassicyApp id={NOTES} name="Notes" icon="">
				<ClassicyWindow
					id="notes"
					appId={NOTES}
					title="Notes"
					appMenu={[{ id: "file", title: "File" }]}
					initialSize={[200, 200]}
					initialPosition={[100, 100]}
				>
					<textarea aria-label="Note" />
				</ClassicyWindow>
			</ClassicyApp>
			<ClassicyControlStrip
				disabledModules={Object.values(CLASSICY_CONTROL_STRIP_MODULE_IDS)}
			/>
		</ClassicyContextualMenuProvider>,
		{ container: desktop },
	);
	act(() => {
		dispatch({
			type: "ClassicyAppOpen",
			app: { id: NOTES, name: "Notes", icon: "" },
		});
	});
	const note = screen.getByLabelText("Note") as HTMLTextAreaElement;
	await user.click(note);
	await user.keyboard("ab");
	expect(note.value).toBe("ab");
	return { user, note };
};

describe("the Control Strip and the keyboard", () => {
	it("leaves the text the keyboard after a module's menu command", async () => {
		const { user, note } = await mount();

		await user.click(screen.getByRole("button", { name: "File Sharing" }));
		expect(document.activeElement).toBe(note);
		const item = screen.getByRole("menuitem", { name: "Share Now" });
		await user.click(item);
		dispatchAnimationEnd(item);
		await waitFor(() => expect(chosen).toHaveBeenCalled());
		await waitFor(() =>
			expect(screen.queryByRole("menuitem", { name: "Share Now" })).toBeNull(),
		);

		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});

	it("leaves it after a module held and let go off its pop-up", async () => {
		const { user, note } = await mount();
		const level = screen.getByRole("button", { name: "Level" });

		await user.pointer({ keys: "[MouseLeft>]", target: level });
		expect(document.activeElement).toBe(note);
		// Held past the hold delay, the pop-up is a standard menu: let go
		// elsewhere, it closes.
		await new Promise((resolve) => setTimeout(resolve, 550));
		await user.pointer({ keys: "[/MouseLeft]", target: document.body });
		await waitFor(() => expect(screen.queryByText("A level")).toBeNull());

		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});

	it("leaves it after a click on a module that opens, and a second that closes, its pop-up", async () => {
		const { user, note } = await mount();
		const level = screen.getByRole("button", { name: "Level" });

		await user.click(level);
		expect(screen.getByText("A level")).toBeInTheDocument();
		await user.click(level);
		await waitFor(() => expect(screen.queryByText("A level")).toBeNull());

		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});

	it.each([
		["the tab", "Collapse or resize Control Strip"],
		["the collapse box", "Collapse Control Strip"],
	])("leaves it after a click on %s", async (_what, name) => {
		const { user, note } = await mount();

		await user.click(screen.getByRole("button", { name }));

		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});

	it("takes no focus from a press on the strip's own surface", async () => {
		const { user, note } = await mount();

		await user.pointer({
			keys: "[MouseLeft]",
			target: screen.getByRole("toolbar", { name: "Control Strip" }),
		});

		expect(document.activeElement).toBe(note);
	});

	// The strip's own controls stay keyboard stops: Tab from the text
	// reaches a module, and Down Arrow opens its menu.
	it("still takes the keyboard's own way: Tab reaches a module", async () => {
		const { user, note } = await mount();
		const sharing = screen.getByRole("button", { name: "File Sharing" });
		expect(document.activeElement).toBe(note);
		const stops: Element[] = [];
		for (let i = 0; i < 20 && document.activeElement !== sharing; i++) {
			await user.tab();
			if (document.activeElement) stops.push(document.activeElement);
		}
		expect(document.activeElement).toBe(sharing);
		// It came by Tab, through the strip's own stops.
		expect(stops.length).toBeGreaterThan(0);
		await user.keyboard("{ArrowDown}");
		expect(screen.getByRole("menuitem", { name: "Share Now" })).toBeTruthy();
	});

	// A module's pop-up is portaled out of the strip, and its own controls
	// take the focus from a press as anywhere else: the strip's rule is for
	// its own elements only.
	it.each([
		["a button", () => screen.getByRole("button", { name: "Apply" })],
		["a field", () => screen.getByLabelText("Amount")],
	])("lets %s in a module's pop-up take the focus from a press", async (_what, control) => {
		const { user } = await mount();

		await user.click(screen.getByRole("button", { name: "Panel" }));
		await user.click(control());

		expect(document.activeElement).toBe(control());
	});
});

describe("ClassicyControlStrip.scss: a disabled scroll arrow", () => {
	it("hands its press to the strip under it", () => {
		const css = sass.compile(
			path.resolve(
				process.cwd(),
				"src/SystemFolder/SystemResources/ControlStrip/ClassicyControlStrip.scss",
			),
			{ style: "expanded", loadPaths: [process.cwd()] },
		).css;
		const rule = classicyCssRules(css).find(
			(r) => r.selector.trim() === ".classicyControlStripScroll:disabled",
		);
		expect(rule?.declarations).toContainEqual(["pointer-events", "none"]);
	});
});
