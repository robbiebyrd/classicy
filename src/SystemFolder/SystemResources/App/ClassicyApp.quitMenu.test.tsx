// ClassicyApp's automatic File ▸ Quit (`quitMenuItem`): every app's menus end
// their File menu with Quit, ⌥Q under Platinum and System 7, Exit with no
// shortcut under Windows 98, quitting through the app's quit guard.
import "@/__tests__/withPlatinum";
import { act, waitFor } from "@testing-library/react";
import { produce } from "immer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@/__tests__/test-utils";
import {
	registerClassicyAppearancePackage,
	unregisterClassicyAppearancePackage,
} from "@/Appearance/ClassicyAppearancePackage";
import { CLASSICY_CORE_DEFAULT_THEME } from "@/Appearance/ClassicyCoreTheme";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import { registerClassicyAppQuitGuard } from "@/SystemFolder/SystemResources/App/ClassicyAppQuit";
import {
	hasClassicyAppQuitItem,
	withClassicyAppQuitMenuItem,
} from "@/SystemFolder/SystemResources/App/ClassicyAppQuitMenu";
import { ClassicyDesktop } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktop";
import { runMenuItemAction } from "@/SystemFolder/SystemResources/Menu/ClassicyKeyboardShortcut";
import type { ClassicyMenuItem } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import system7 from "../../../../packages/appearance/system7/src/system7.json";
import windows98 from "../../../../packages/appearance/windows98/src/windows98.json";

const APP = { id: "Host.app", name: "Host", icon: "" };

const FILE_MENU: ClassicyMenuItem[] = [
	{
		id: "Host_file",
		title: "File",
		menuChildren: [{ id: "Host_new", title: "New" }, { id: "spacer" }],
	},
	{
		id: "Host_edit",
		title: "Edit",
		menuChildren: [{ id: "Host_copy", title: "Copy" }],
	},
];
const NO_FILE_MENU: ClassicyMenuItem[] = [
	{
		id: "Host_view",
		title: "View",
		menuChildren: [{ id: "Host_zoom", title: "Zoom" }],
	},
];
const OWN_QUIT_MENU: ClassicyMenuItem[] = [
	{
		id: "Host_file",
		title: "File",
		menuChildren: [
			{ id: "Host.app_quit", title: "Quit", keyboardShortcut: "⌃Q" },
			{ id: "Host_new", title: "New" },
		],
	},
];

const appMenuInBar = () =>
	useAppManager.getState().System.Manager.Desktop.appMenu ?? [];
const isOpen = () =>
	useAppManager.getState().System.Manager.Applications.apps[APP.id]?.open;
const fileOf = (menus: ClassicyMenuItem[]) =>
	menus.find((m) => m.title === "File");
const quitOf = (menus: ClassicyMenuItem[]) =>
	fileOf(menus)?.menuChildren?.find((i) => i.id === `${APP.id}_quit`);

type Props = Partial<Parameters<typeof ClassicyApp>[0]> & {
	appMenu?: ClassicyMenuItem[];
	modal?: boolean;
};

const renderHost = ({ appMenu = FILE_MENU, modal, ...app }: Props = {}) => {
	const view = render(
		<ClassicyApp {...APP} {...app}>
			<ClassicyWindow
				id="doc"
				appId={APP.id}
				title="Doc"
				appMenu={appMenu}
				modal={modal}
				initialSize={[200, 100]}
				initialPosition={[10, 10]}
			>
				<p>text</p>
			</ClassicyWindow>
		</ClassicyApp>,
	);
	act(() => {
		dispatch({ type: "ClassicyAppOpen", app: APP });
		dispatch({ type: "ClassicyAppFocus", app: { id: APP.id } });
	});
	return view;
};

describe("withClassicyAppQuitMenuItem", () => {
	const quit: ClassicyMenuItem = { id: "A.app_quit", title: "Quit" };
	const file: ClassicyMenuItem = { id: "A.app_file", title: "File" };

	it("ends the File menu with a divider and Quit, trailing dividers giving way", () => {
		const out = withClassicyAppQuitMenuItem(FILE_MENU, quit, file);
		expect(out[0].menuChildren?.map((i) => i.id)).toEqual([
			"Host_new",
			"spacer",
			"A.app_quit",
		]);
		expect(out[1]).toBe(FILE_MENU[1]);
		// The given menus are not edited in place.
		expect(FILE_MENU[0].menuChildren).toHaveLength(2);
	});

	it("puts Quit alone in an empty File menu, found by its id or its title", () => {
		const out = withClassicyAppQuitMenuItem(
			[{ id: "x_file", title: "Archivo", menuChildren: [] }],
			quit,
			file,
		);
		expect(out[0].menuChildren).toEqual([quit]);
	});

	it("leads with a File menu holding Quit when there is none", () => {
		const out = withClassicyAppQuitMenuItem(NO_FILE_MENU, quit, file);
		expect(out).toEqual([{ ...file, menuChildren: [quit] }, NO_FILE_MENU[0]]);
		expect(withClassicyAppQuitMenuItem([], quit, file)).toEqual([
			{ ...file, menuChildren: [quit] },
		]);
	});

	it("leaves menus that already hold a Quit item, at any depth, as they are", () => {
		expect(withClassicyAppQuitMenuItem(OWN_QUIT_MENU, quit, file)).toBe(
			OWN_QUIT_MENU,
		);
		const nested: ClassicyMenuItem[] = [
			{
				id: "m",
				title: "App",
				menuChildren: [
					{
						id: "sub",
						title: "More",
						menuChildren: [{ id: "leave", title: "Quit" }],
					},
				],
			},
		];
		expect(hasClassicyAppQuitItem(nested)).toBe(true);
		expect(withClassicyAppQuitMenuItem(nested, quit, file)).toBe(nested);
	});
});

describe("ClassicyApp's automatic Quit item", () => {
	const unregisters: (() => void)[] = [];
	beforeEach(() => {
		useAppManager.setState(DefaultAppManagerState, true);
	});
	afterEach(() => {
		for (const off of unregisters.splice(0)) off();
	});

	it("ends the window's File menu with Quit ⌥Q under Platinum, after a divider", () => {
		renderHost();
		const bar = appMenuInBar();
		expect(fileOf(bar)?.menuChildren?.map((i) => i.id ?? i.title)).toEqual([
			"Host_new",
			"spacer",
			"Host.app_quit",
		]);
		const quit = quitOf(bar);
		expect(quit).toMatchObject({ title: "Quit", keyboardShortcut: "⌥Q" });
		// Platinum has no access keys: none is stored.
		expect(quit && "accessKey" in quit).toBe(false);
		// The Edit menu is untouched.
		expect(bar[1]).toEqual(FILE_MENU[1]);
	});

	it("adds a File menu holding Quit to menus with none", () => {
		renderHost({ appMenu: NO_FILE_MENU });
		const bar = appMenuInBar();
		expect(bar.map((m) => m.title)).toEqual(["File", "View"]);
		expect(bar[0].id).toBe("Host.app_file");
		expect(bar[0].menuChildren?.map((i) => i.id)).toEqual(["Host.app_quit"]);
	});

	it("leaves an empty appMenu empty: the window keeps no menus", () => {
		renderHost({ appMenu: [] });
		expect(appMenuInBar()).toEqual([]);
	});

	it("adds none when the app opts out (quitMenuItem={false})", () => {
		renderHost({ quitMenuItem: false });
		expect(appMenuInBar()).toEqual(FILE_MENU);
	});

	it("adds no second Quit to menus holding the app's own", () => {
		renderHost({ appMenu: OWN_QUIT_MENU });
		expect(appMenuInBar()).toEqual(OWN_QUIT_MENU);
	});

	it("adds none to an extension's menus", () => {
		renderHost({ extension: true });
		expect(
			useAppManager.getState().System.Manager.Applications.apps[APP.id]?.windows
				?.doc?.menuBar,
		).toEqual(FILE_MENU);
	});

	it("leaves a modal window's menus as given", () => {
		renderHost({ modal: true });
		expect(
			useAppManager.getState().System.Manager.Applications.apps[APP.id]?.windows
				?.doc?.menuBar,
		).toEqual(FILE_MENU);
	});

	it("takes the app's own chord, or none, under a Mac package", () => {
		const { unmount } = renderHost({
			quitMenuItem: { keyboardShortcut: "⌃Q" },
		});
		expect(quitOf(appMenuInBar())?.keyboardShortcut).toBe("⌃Q");
		unmount();
		useAppManager.setState(DefaultAppManagerState, true);
		renderHost({ quitMenuItem: { keyboardShortcut: false } });
		const quit = quitOf(appMenuInBar());
		expect(quit?.title).toBe("Quit");
		expect(quit?.keyboardShortcut).toBeUndefined();
	});

	it("ends the windowless menus' File menu with Quit too", () => {
		render(
			<ClassicyApp
				{...APP}
				windowlessMenu={[
					{
						id: "Host_file",
						title: "File",
						menuChildren: [{ id: "Host_open", title: "Open…" }],
					},
				]}
			/>,
		);
		act(() => {
			dispatch({ type: "ClassicyAppOpen", app: APP });
			dispatch({ type: "ClassicyAppFocus", app: { id: APP.id } });
		});
		expect(
			fileOf(appMenuInBar())?.menuChildren?.map((i) => i.id ?? i.title),
		).toEqual(["Host_open", "spacer", "Host.app_quit"]);
	});

	it("quits through the app's quit guard: a refusal keeps it open", async () => {
		let answer = false;
		const guard = vi.fn(() => answer);
		unregisters.push(registerClassicyAppQuitGuard(APP.id, guard));
		renderHost();
		const quit = quitOf(appMenuInBar());
		expect(quit).toBeDefined();
		// As a menu choice and its keyboard equivalent run it.
		act(() => runMenuItemAction(quit as ClassicyMenuItem, dispatch));
		await waitFor(() => expect(guard).toHaveBeenCalledTimes(1));
		await act(async () => {});
		expect(isOpen()).toBe(true);
		answer = true;
		act(() => runMenuItemAction(quit as ClassicyMenuItem, dispatch));
		await waitFor(() => expect(isOpen()).toBe(false));
	});
});

describe("the automatic Quit under each package's layout", () => {
	const PROBE = "quit-menu-probe";
	const registerProbe = (layout: unknown) => {
		registerClassicyAppearancePackage({
			id: PROBE,
			name: "Quit Probe",
			css: "",
			defaults: {
				...CLASSICY_CORE_DEFAULT_THEME,
				id: `${PROBE}-default`,
				package: PROBE,
			},
			layout: layout as never,
		});
		useAppManager.setState(
			produce(DefaultAppManagerState, (draft) => {
				draft.System.Manager.Appearance.packageId = PROBE;
			}),
			true,
		);
	};
	afterEach(() => {
		unregisterClassicyAppearancePackage(PROBE);
		useAppManager.setState(DefaultAppManagerState, true);
	});

	it("is Quit ⌥Q under System 7's layout", () => {
		registerProbe(system7.layout);
		renderHost();
		expect(quitOf(appMenuInBar())).toMatchObject({
			title: "Quit",
			keyboardShortcut: "⌥Q",
		});
	});

	it("keeps an app's own Quit chord under System 7's layout (#371)", () => {
		registerProbe(system7.layout);
		// A chord distinct from the package default (⌥Q), so this proves the
		// app's own chord is kept rather than the default being reapplied.
		renderHost({ quitMenuItem: { keyboardShortcut: "⌥K" } });
		expect(quitOf(appMenuInBar())).toMatchObject({
			title: "Quit",
			keyboardShortcut: "⌥K",
		});
	});

	it("drops an app's own Quit chord under Windows 98's layout, so bundled apps' Exit has no shortcut like the host's (#371)", () => {
		registerProbe(windows98.layout);
		renderHost({ quitMenuItem: { keyboardShortcut: "⌥Q" } });
		const quit = quitOf(appMenuInBar());
		expect(quit?.title).toBe("Quit");
		expect(quit?.keyboardShortcut).toBeUndefined();
	});

	it("is Exit, access key X, with no shortcut, ending File under Windows 98's layout", async () => {
		registerProbe(windows98.layout);
		renderHost();
		const stored = quitOf(appMenuInBar());
		expect(stored?.keyboardShortcut).toBeUndefined();
		// Unmarked as stored (WIG Table B.5); the window's bar gives it X.
		expect(stored?.accessKey).toBe("");
		const bar = await waitFor(() => {
			const el = document.querySelector<HTMLElement>(".classicyWindowMenuBar");
			expect(el).not.toBeNull();
			return el as HTMLElement;
		});
		const file = bar.querySelector(
			":scope > .classicyMenuWrapper > ul > li",
		) as HTMLElement;
		expect(file.querySelector(":scope > p")?.textContent).toBe("File");
		const rows = Array.from(
			file.querySelectorAll(":scope > .classicyMenuWrapper > ul > *"),
		);
		const titles = rows.map((row) =>
			row.tagName === "HR"
				? "—"
				: (row.querySelector(":scope > p")?.textContent ?? "").trim(),
		);
		expect(titles.slice(-2)).toEqual(["—", "Exit"]);
		const exit = rows[rows.length - 1];
		expect(
			exit
				.querySelector('[data-classicy-part="access-key"]')
				?.textContent?.toLowerCase(),
		).toBe("x");
		expect(exit.textContent).not.toMatch(/Alt|Ctrl/);
	});
});

describe("the desktop's own apps", () => {
	beforeEach(() => {
		localStorage.clear();
		useAppManager.setState(DefaultAppManagerState, true);
	});

	it("gives the Finder's menus and the extensions' none", async () => {
		render(
			<ClassicyAppManagerProvider>
				<ClassicyDesktop controlStrip={false} />
			</ClassicyAppManagerProvider>,
		);
		await waitFor(() =>
			expect(
				useAppManager.getState().System.Manager.Applications.apps["Finder.app"],
			).toBeDefined(),
		);
		const apps = useAppManager.getState().System.Manager.Applications.apps;
		const finder = apps["Finder.app"];
		const finderMenus = [
			...(useAppManager.getState().System.Manager.Desktop.appMenu ?? []),
			...Object.values(finder?.windows ?? {}).flatMap((w) => w.menuBar ?? []),
		];
		expect(hasClassicyAppQuitItem(finderMenus)).toBe(false);
		for (const app of Object.values(apps)) {
			if (app.extension !== true) continue;
			for (const w of Object.values(app.windows ?? {}))
				expect(hasClassicyAppQuitItem(w.menuBar ?? [])).toBe(false);
		}
	});
});
