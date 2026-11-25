// A menu never has the keyboard (Mac OS 8.1, Note Pad: after a menu is used
// the next key goes to the insertion point). Every menu surface gives the
// active window its keyboard focus back when the menus a press opened
// close: the screen menu bar, a contextual menu, a menu-bar extension's
// pull-down and a window's own menu bar (the `window` placement). Against
// the real store, the real components and `user-event`, which moves the
// focus on a press as a browser does.
import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dispatchAnimationEnd } from "@/__tests__/animationEnd";
import { render, screen, userEvent, waitFor } from "@/__tests__/test-utils";
import {
	registerClassicyAppearancePackage,
	unregisterClassicyAppearancePackage,
} from "@/Appearance/ClassicyAppearancePackageRegistry";
import { getTheme } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { registerClassicySoundPack } from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundPacks";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import { ClassicyContextualMenuProvider } from "@/SystemFolder/SystemResources/ContextualMenu/ClassicyContextualMenuProvider";
import { ClassicyDesktopMenuBar } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyDesktopMenuBar";
import { ClassicyMenuBarExtension } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyMenuBarExtension";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const NOTES = "Notes.app";

let desktop: HTMLElement;
beforeEach(() => {
	localStorage.clear();
	useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	(document.activeElement as HTMLElement | null)?.blur?.();
	desktop = document.createElement("div");
	desktop.id = "classicyDesktop";
	desktop.className = "classicyDesktop";
	desktop.tabIndex = -1;
	document.body.append(desktop);
});
afterEach(() => {
	desktop.remove();
	vi.restoreAllMocks();
});

/** Notes in front, its text focused, "ab" typed; `extra` beside it. */
const mount = async ({
	chosen,
	extra,
}: {
	chosen: () => void;
	extra?: React.ReactNode;
}) => {
	const user = userEvent.setup({ delay: null });
	const commands: ClassicyMenuItem[] = [
		{ id: "copy", title: "Copy", onClickFunc: chosen },
	];
	render(
		<ClassicyContextualMenuProvider>
			<ClassicyDesktopMenuBar />
			<ClassicyApp id={NOTES} name="Notes" icon="">
				<ClassicyWindow
					id="notes"
					appId={NOTES}
					title="Notes"
					appMenu={[
						{
							id: "notes_edit",
							title: "Edit",
							menuChildren: [
								{
									id: "notes_nothing",
									title: "Do Nothing",
									onClickFunc: chosen,
								},
							],
						},
					]}
					contextMenu={commands}
					initialSize={[200, 200]}
					initialPosition={[100, 100]}
				>
					<textarea aria-label="Note" />
				</ClassicyWindow>
			</ClassicyApp>
			{extra}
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

/**
 * A command chosen from an open menu: its row flashes, then the action runs
 * and the menu closes. jsdom runs no animation, so the flash's end is sent.
 */
const choose = async (
	user: ReturnType<typeof userEvent.setup>,
	title: string,
	chosen: ReturnType<typeof vi.fn>,
) => {
	const row = (await screen.findByText(title)).closest(
		".classicyMenuItem",
	) as HTMLElement;
	await user.click(row);
	dispatchAnimationEnd(row);
	await waitFor(() => expect(chosen).toHaveBeenCalled());
};

describe("the keyboard after a menu command", () => {
	it("is the text's after a contextual-menu command", async () => {
		const chosen = vi.fn();
		const { user, note } = await mount({ chosen });

		await user.pointer({ keys: "[MouseRight]", target: note });
		await choose(user, "Copy", chosen);

		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});

	it("is the text's after a command from the screen menu bar's menu", async () => {
		const chosen = vi.fn();
		const { user, note } = await mount({ chosen });

		await user.click(screen.getByText("Edit"));
		await choose(user, "Do Nothing", chosen);

		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});

	it("is the text's after a menu-bar extension's pull-down command", async () => {
		const chosen = vi.fn();
		const { user, note } = await mount({
			chosen,
			extra: (
				<ClassicyMenuBarExtension
					id="test-extension"
					title="Extension"
					icon="ext.png"
					menuItems={[{ id: "ext_go", title: "Go There", onClickFunc: chosen }]}
				/>
			),
		});

		await user.click(screen.getByRole("button", { name: "Extension" }));
		await choose(user, "Go There", chosen);

		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});
});

// Mac OS 8.1: a click on the menu bar's clock (it showed the date) left Note
// Pad's insertion point where it was, and the next key went there. A press
// on the screen bar anywhere but on a menu title moves no DOM focus.
describe("the keyboard after a press on the screen menu bar outside its titles", () => {
	it("stays with the text after a click on the clock, which still shows the date", async () => {
		const chosen = vi.fn();
		const { user, note } = await mount({ chosen });
		const clock = desktop.querySelector(
			'[data-classicy-part="clock"]',
		) as HTMLElement;
		expect(clock).not.toBeNull();
		const before = clock.textContent;

		await user.click(clock);

		expect(clock.textContent).not.toBe(before);
		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});

	it("stays with the text after a click on the bar's empty stretch", async () => {
		const chosen = vi.fn();
		const { user, note } = await mount({ chosen });

		await user.click(
			desktop.querySelector(
				".classicyDesktopMenuBar > .classicyDesktopMenu",
			) as HTMLElement,
		);

		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});
});

describe("the keyboard after a command from a window's own menu bar", () => {
	const PACKAGE = "test-menus-in-windows";
	beforeEach(() => {
		registerClassicySoundPack({
			id: PACKAGE,
			name: "Menus in windows",
			src: ["menus.ogg"],
			sprite: {},
		});
		const theme = getTheme("default");
		registerClassicyAppearancePackage({
			id: PACKAGE,
			name: "Menus in windows",
			css: "",
			defaults: {
				...theme,
				id: `${PACKAGE}-default`,
				package: PACKAGE,
				sound: { ...theme.sound, pack: PACKAGE },
			},
			layout: {
				window: { growBoxCorner: "bottom-right" },
				menuBar: { placement: "window" },
				desktop: { iconGridOrigin: "top-right" },
			},
		});
		act(() => {
			useAppManager.setState((state) => {
				const next = structuredClone(state);
				next.System.Manager.Appearance.packageId = PACKAGE;
				return next;
			}, true);
		});
	});
	afterEach(() => {
		unregisterClassicyAppearancePackage(PACKAGE);
	});

	it("is the text's: a focus on the window's own menus is not the window's", async () => {
		const chosen = vi.fn();
		const { user, note } = await mount({ chosen });
		const bar = desktop.querySelector(
			'[data-classicy-part="window-menu-bar"]',
		) as HTMLElement;
		expect(bar).not.toBeNull();

		await user.click(
			Array.from(bar.querySelectorAll("p")).find(
				(p) => p.textContent === "Edit",
			) as HTMLElement,
		);
		await choose(user, "Do Nothing", chosen);

		expect(document.activeElement).toBe(note);
		await user.keyboard("c");
		expect(note.value).toBe("abc");
	});
});
