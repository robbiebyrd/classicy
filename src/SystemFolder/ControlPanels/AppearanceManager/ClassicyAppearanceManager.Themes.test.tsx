// The core registers no Appearance Package: the panel's tests draw Platinum.
import "@/__tests__/withPlatinum";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	act,
	fireEvent,
	render,
	renderHook,
	screen,
	userEvent,
	within,
} from "@/__tests__/test-utils";
import { registerClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackageRegistry";
import { resolveClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { CLASSICY_DEFAULT_APPEARANCE_LAYOUT } from "@/Appearance/useClassicyAppearanceLayout";
import {
	type ClassicyTheme,
	getTheme,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { ClassicyAppearanceManager } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager";
import { useThemesTab } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes";
import { APPEARANCE_MANAGER_APP_ID } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManagerManifest";
import {
	listClassicyPackageThemes,
	listClassicyThemes,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyCustomTheme";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { ClassicyAppManagerProvider } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerContext";
import {
	dispatch,
	useAppManager,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";

const baseProps: Parameters<typeof useThemesTab>[0] = {
	packageIcon: "/platinum-icon.png",
	packageName: "Platinum",
	themesList: [{ value: "default", label: "Platinum" }],
	switchTheme: vi.fn(),
	activeThemeId: "default",
	scrollArrows: "together",
	scrollArrowLayouts: ["together", "single"],
	setScrollArrows: vi.fn(),
	doubleClickTitleToCollapse: true,
	toggleDoubleClickTitleToCollapse: vi.fn(),
	uiScale: 1,
	setUiScale: vi.fn(),
	saveTheme: vi.fn(),
	loadThemeFile: vi.fn(),
};

const Host = (props: Partial<typeof baseProps>) => {
	const tab = useThemesTab({ ...baseProps, ...props });
	return <div>{tab.children}</div>;
};

const scrollArrowsMenu = () =>
	screen.getByRole("combobox", { name: "Scroll arrows:" });
const doubleClickBox = () =>
	screen.getByRole("checkbox", {
		name: "Double-click title bar to collapse windows",
	});

describe("useThemesTab — scroll arrows", () => {
	// The menu's rows, which exist only while it is open.
	const openedLayouts = async () => {
		await userEvent.setup().click(scrollArrowsMenu());
		return screen.getAllByRole("option").map((row) => row.textContent);
	};

	it("is titled 'Themes'", () => {
		const { result } = renderHook(() => useThemesTab(baseProps));
		expect(result.current.title).toBe("Themes");
	});

	it("lists the package's layouts in its order", async () => {
		render(<Host scrollArrowLayouts={["together", "single"]} />);
		expect(await openedLayouts()).toEqual([
			"Both at one end (Smart Scrolling)",
			"One at each end",
		]);
	});

	it("shows the layout drawn", () => {
		render(<Host scrollArrows="single" />);
		expect(scrollArrowsMenu()).toHaveTextContent(/^One at each end$/);
	});

	it("stores the layout chosen", async () => {
		const setScrollArrows = vi.fn();
		const user = userEvent.setup();
		render(<Host setScrollArrows={setScrollArrows} />);
		await user.click(scrollArrowsMenu());
		await user.click(screen.getByRole("option", { name: "One at each end" }));
		expect(setScrollArrows.mock.calls).toEqual([["single"]]);
	});

	it("offers the third layout when the package has it", async () => {
		render(
			<Host scrollArrows="single" scrollArrowLayouts={["single", "double"]} />,
		);
		expect(await openedLayouts()).toEqual([
			"One at each end",
			"Both at each end",
		]);
	});

	it("shows no choice under a package with one layout", () => {
		render(<Host scrollArrows="single" scrollArrowLayouts={["single"]} />);
		expect(screen.queryByLabelText("Scroll arrows:")).toBeNull();
		expect(screen.queryByText("Scroll arrows:")).toBeNull();
	});

	it("has no Smart Scrolling check box", () => {
		render(<Host />);
		expect(
			screen.queryByRole("checkbox", { name: /Smart Scrolling/ }),
		).toBeNull();
	});
});

// The panel hands the tab the active package's list and the layout drawn, and
// stores a choice. Its own window alone: no desktop is needed.
describe("Appearance Manager — scroll arrows", { timeout: 15_000 }, () => {
	const ONE_LAYOUT = "test-one-arrow-layout";
	const appearance = () => useAppManager.getState().System.Manager.Appearance;

	beforeEach(() => {
		localStorage.clear();
		sessionStorage.clear();
		useAppManager.setState(structuredClone(DefaultAppManagerState), true);
	});

	// By id: a role query over the whole panel costs seconds in jsdom.
	const menuIn = (panel: HTMLElement) =>
		panel.querySelector<HTMLElement>("#appearance_scroll_arrows");

	const openPanel = async () => {
		render(
			<ClassicyAppManagerProvider>
				<ClassicyAppearanceManager />
			</ClassicyAppManagerProvider>,
		);
		act(() =>
			dispatch({
				type: "ClassicyAppOpen",
				app: {
					id: APPEARANCE_MANAGER_APP_ID,
					name: "Appearance Manager",
					icon: "",
				},
			}),
		);
		return screen.findByRole("application", { name: "Appearance Manager" });
	};

	it("draws the active package's choice and stores a new one", async () => {
		const user = userEvent.setup();
		const panel = await openPanel();
		const menu = menuIn(panel) as HTMLElement;
		expect(menu).toHaveTextContent("Both at one end (Smart Scrolling)");
		await user.click(menu);
		await user.click(screen.getByRole("option", { name: "One at each end" }));
		expect(appearance().scrollArrows).toBe("single");
		expect(appearance().smartScrolling).toBe(false);
		expect(menu).toHaveTextContent("One at each end");
	});

	it("shows the layout drawn for a stored one the package lacks", async () => {
		const panel = await openPanel();
		act(() =>
			dispatch({ type: "ClassicyDesktopSetScrollArrows", arrows: "double" }),
		);
		expect(menuIn(panel)).toHaveTextContent(
			"Both at one end (Smart Scrolling)",
		);
		expect(appearance().scrollArrows).toBe("double");
	});

	it("has no menu under a package without the key", async () => {
		registerClassicyAppearancePackage({
			id: ONE_LAYOUT,
			name: "One Arrow Layout",
			css: "",
			defaults: {
				...getTheme("default"),
				id: `${ONE_LAYOUT}-default`,
				package: ONE_LAYOUT,
			},
			layout: CLASSICY_DEFAULT_APPEARANCE_LAYOUT,
		});
		const panel = await openPanel();
		act(() =>
			dispatch({
				type: "ClassicyDesktopChangeAppearancePackage",
				packageId: ONE_LAYOUT,
			}),
		);
		expect(
			within(panel).getByText(
				"The current Appearance Package is One Arrow Layout",
			),
		).toBeInTheDocument();
		expect(menuIn(panel)).toBeNull();
		expect(within(panel).queryByText("Scroll arrows:")).toBeNull();
	});
});

describe("useThemesTab — Appearance Package", () => {
	it("names the active package", () => {
		render(<Host packageName="Platinum" />);
		expect(
			screen.getByText("The current Appearance Package is Platinum"),
		).toBeInTheDocument();
	});

	it("shows the package's own icon", () => {
		const { container } = render(<Host packageIcon="/irix.png" />);
		expect(container.querySelector("img")?.getAttribute("src")).toBe(
			"/irix.png",
		);
	});

	it("shows the generic package glyph for a package with no icon", () => {
		const glyph = resolveClassicyAsset("icons", "system.extension");
		expect(glyph).toBeTruthy();
		const { container } = render(
			<Host packageIcon={undefined} packageName="Test Pack" />,
		);
		expect(
			screen.getByText("The current Appearance Package is Test Pack"),
		).toBeInTheDocument();
		expect(container.querySelector("img")?.getAttribute("src")).toBe(glyph);
	});
});

describe("useThemesTab — custom themes", () => {
	it("shows Custom as the selected theme when it is active", () => {
		render(
			<Host
				themesList={[
					{ value: "default", label: "Platinum" },
					{ value: "custom", label: "Custom" },
				]}
				activeThemeId="custom"
			/>,
		);
		expect(
			screen.getByRole("combobox", { name: "Selected Theme" }),
		).toHaveTextContent("Custom");
	});
});

describe("useThemesTab — interface scale (#365)", () => {
	it("shows the current scale and sets a new one as a number", async () => {
		const user = userEvent.setup();
		const setUiScale = vi.fn();
		render(<Host uiScale={1.5} setUiScale={setUiScale} />);
		const combo = screen.getByRole("combobox", { name: "Interface scale" });
		expect(combo).toHaveTextContent("150%");
		await user.click(combo);
		await user.click(screen.getByRole("option", { name: "120%" }));
		expect(setUiScale).toHaveBeenCalledWith(1.2);
	});
});

describe("listClassicyThemes", () => {
	const theme = (id: string) => ({ id, name: id }) as unknown as ClassicyTheme;

	it("lists built-ins first, then custom themes", () => {
		expect(
			listClassicyThemes({
				availableThemes: [theme("default"), theme("azul")],
				customThemes: [theme("custom")],
			}).map((t) => t.id),
		).toEqual(["default", "azul", "custom"]);
	});

	it("tolerates state without customThemes", () => {
		expect(
			listClassicyThemes({ availableThemes: [theme("default")] }).map(
				(t) => t.id,
			),
		).toEqual(["default"]);
	});
});

describe("listClassicyPackageThemes", () => {
	const theme = (id: string, pkg: string, name = id) =>
		({ id, name, package: pkg }) as unknown as ClassicyTheme;

	it("lists the package's presets and loaded themes once each, then its custom themes", () => {
		expect(
			listClassicyPackageThemes(
				{
					availableThemes: [
						theme("default", "platinum", "Loaded Platinum"),
						theme("host", "platinum"),
						theme("other", "test-pack"),
					],
					customThemes: [
						theme("custom", "platinum"),
						theme("custom-test-pack", "test-pack"),
					],
				},
				{
					id: "platinum",
					presets: [theme("default", "platinum"), theme("azul", "platinum")],
				},
			).map((t) => [t.id, t.name]),
		).toEqual([
			// A loaded theme with a preset's id replaces the preset, as
			// ChangeTheme activates the loaded one first.
			["default", "Loaded Platinum"],
			["azul", "azul"],
			["host", "host"],
			["custom", "custom"],
		]);
	});

	it("lists another package's presets and none of Platinum's", () => {
		expect(
			listClassicyPackageThemes(
				{
					availableThemes: [theme("default", "platinum")],
					customThemes: [theme("custom", "platinum")],
				},
				{ id: "test-pack", presets: [theme("tp-one", "test-pack")] },
			).map((t) => t.id),
		).toEqual(["tp-one"]);
	});
});

describe("listClassicyPackageThemes — a package's defaults (J-R22)", () => {
	const theme = (id: string, pkg: string, name = id) =>
		({ id, name, package: pkg }) as unknown as ClassicyTheme;

	it("lists the defaults first when no preset has their id", () => {
		expect(
			listClassicyPackageThemes(
				{ availableThemes: [theme("default", "platinum")], customThemes: [] },
				{
					id: "irix",
					defaults: theme("indigo", "irix"),
					presets: [theme("dusk", "irix")],
				},
			).map((t) => t.id),
		).toEqual(["indigo", "dusk"]);
	});

	it("lists a package with defaults only", () => {
		expect(
			listClassicyPackageThemes(
				{ availableThemes: [], customThemes: [] },
				{ id: "irix", defaults: theme("indigo", "irix") },
			).map((t) => t.id),
		).toEqual(["indigo"]);
	});

	it("does not list the defaults twice when a preset has their id", () => {
		expect(
			listClassicyPackageThemes(
				{ availableThemes: [], customThemes: [] },
				{
					id: "irix",
					defaults: theme("indigo", "irix", "Defaults"),
					presets: [theme("dusk", "irix"), theme("indigo", "irix", "Preset")],
				},
			).map((t) => [t.id, t.name]),
		).toEqual([
			["dusk", "dusk"],
			["indigo", "Preset"],
		]);
	});
});

// #280: Smart Scrolling's neighbor on the Mac OS 8 Appearance Options tab.
describe("useThemesTab — Double-click title bar to collapse", () => {
	it("renders the checkbox checked when on", () => {
		render(<Host doubleClickTitleToCollapse={true} />);
		expect(doubleClickBox()).toBeChecked();
	});

	it("renders the checkbox unchecked when off", () => {
		render(<Host doubleClickTitleToCollapse={false} />);
		expect(doubleClickBox()).not.toBeChecked();
	});

	it("sits directly after the scroll arrow menu", () => {
		const { container } = render(<Host />);
		const controls = [
			...container.querySelectorAll('[role="combobox"], [type="checkbox"]'),
		];
		expect(controls.indexOf(scrollArrowsMenu())).toBeGreaterThan(-1);
		expect(controls.indexOf(doubleClickBox())).toBe(
			controls.indexOf(scrollArrowsMenu()) + 1,
		);
	});

	it("fires toggleDoubleClickTitleToCollapse(false) when unchecked", async () => {
		const toggleDoubleClickTitleToCollapse = vi.fn();
		const user = userEvent.setup();
		render(
			<Host
				doubleClickTitleToCollapse={true}
				toggleDoubleClickTitleToCollapse={toggleDoubleClickTitleToCollapse}
			/>,
		);
		await user.click(doubleClickBox());
		expect(toggleDoubleClickTitleToCollapse).toHaveBeenCalledWith(false);
	});

	it("fires toggleDoubleClickTitleToCollapse(true) when checked", async () => {
		const toggleDoubleClickTitleToCollapse = vi.fn();
		const user = userEvent.setup();
		render(
			<Host
				doubleClickTitleToCollapse={false}
				toggleDoubleClickTitleToCollapse={toggleDoubleClickTitleToCollapse}
			/>,
		);
		await user.click(doubleClickBox());
		expect(toggleDoubleClickTitleToCollapse).toHaveBeenCalledWith(true);
	});
});

// #269: save the active theme to a file, and load one back.
describe("useThemesTab — Save Theme… / Load Theme…", () => {
	const fileInput = () =>
		screen.getByTestId("appearance_theme_file_input") as HTMLInputElement;

	it("renders both buttons and a hidden JSON file input", () => {
		render(<Host />);
		expect(
			screen.getByRole("button", { name: "Save Theme…" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Load Theme…" }),
		).toBeInTheDocument();
		expect(fileInput().type).toBe("file");
		expect(fileInput().accept).toBe("application/json,.json");
		expect(fileInput()).not.toBeVisible();
	});

	it("Save Theme… calls saveTheme", async () => {
		const saveTheme = vi.fn();
		const user = userEvent.setup();
		render(<Host saveTheme={saveTheme} />);
		await user.click(screen.getByRole("button", { name: "Save Theme…" }));
		expect(saveTheme).toHaveBeenCalledTimes(1);
	});

	it("Load Theme… opens the file picker", async () => {
		const user = userEvent.setup();
		render(<Host />);
		const click = vi.spyOn(fileInput(), "click");
		await user.click(screen.getByRole("button", { name: "Load Theme…" }));
		expect(click).toHaveBeenCalledTimes(1);
	});

	it("hands the picked file to loadThemeFile and clears the input", () => {
		const loadThemeFile = vi.fn();
		render(<Host loadThemeFile={loadThemeFile} />);
		const file = new File(["{}"], "ocean.classicy-theme.json", {
			type: "application/json",
		});
		fireEvent.change(fileInput(), { target: { files: [file] } });
		expect(loadThemeFile).toHaveBeenCalledWith(file);
		expect(fileInput().value).toBe("");
	});

	it("ignores a canceled pick", () => {
		const loadThemeFile = vi.fn();
		render(<Host loadThemeFile={loadThemeFile} />);
		fireEvent.change(fileInput(), { target: { files: [] } });
		expect(loadThemeFile).not.toHaveBeenCalled();
	});
});
