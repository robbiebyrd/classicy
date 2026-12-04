import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@/__tests__/test-utils";
import { registerTestAppsPackage } from "@/__tests__/testAppsPackage";
import {
	registerTestRenamePackage,
	TEST_RENAME_PACKAGE_ID,
	TEST_RENAMED_ICON,
} from "@/__tests__/testRenamePackage";
import { unregisterClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackage";
import { connectClassicyAssetPackageSource } from "@/Appearance/ClassicyAssetPackageSource.internal";
import { registerClassicySystemArt } from "@/Appearance/ClassicyAssetRegistry";
import { ClassicyStartupScreen } from "@/SystemFolder/SystemResources/Boot/ClassicyStartupScreen";
import { resetStartupScreenSession } from "@/SystemFolder/SystemResources/Boot/ClassicyStartupScreenSession";

const mockPlayer = vi.hoisted(() => vi.fn());

vi.mock(
	"@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext",
	() => ({
		useSoundDispatch: () => mockPlayer,
	}),
);

vi.mock("@/SystemFolder/ControlPanels/AppearanceManager/ClassicyIcons", () => ({
	ClassicyIcons: { system: { macosSvg: "macos.svg" } },
}));

vi.mock(
	"@/SystemFolder/SystemResources/Boot/ClassicyStartupScreen.scss",
	() => ({}),
);

type MockApp = {
	id: string;
	name: string;
	icon: string;
	open: boolean;
	extension?: boolean;
	noBootParade?: boolean;
};

type MockParadeIcon = {
	id: string;
	icon: string;
	name?: string;
	followsAppIcon?: boolean;
};

const mockApps = vi.hoisted(() => ({
	current: {} as Record<string, MockApp>,
}));

const mockParadeIcons = vi.hoisted(() => ({
	current: [] as MockParadeIcon[],
}));

vi.mock(
	"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils",
	() => ({
		useAppManager: (selector: (state: unknown) => unknown) =>
			selector({
				System: {
					Manager: {
						Applications: { apps: mockApps.current },
						Boot: { paradeIcons: mockParadeIcons.current },
					},
				},
			}),
	}),
);

// The store is mocked, so nothing connects the active package id; stand in
// for the store's connection (`Appearance.packageId`).
const activePackage = { id: "platinum" };
connectClassicyAssetPackageSource({
	getId: () => activePackage.id,
	subscribe: () => () => {},
});

describe("ClassicyStartupScreen", () => {
	beforeEach(() => {
		sessionStorage.clear();
		mockPlayer.mockClear();
		mockApps.current = {};
		mockParadeIcons.current = [];
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("renders the splash with logo, wordmark, and Starting Up label", () => {
		const { container } = render(<ClassicyStartupScreen />);
		expect(
			container.querySelector(".classicyStartupScreen"),
		).toBeInTheDocument();
		expect(screen.getByAltText("Classicy")).toBeInTheDocument();
		expect(screen.getByText("Classicy")).toBeInTheDocument();
		expect(screen.getByText("Starting Up…")).toBeInTheDocument();
	});

	it("shows the registered startupLogo by default, including one made after mount", () => {
		registerClassicySystemArt("platinum", { startupLogo: "boot-first.svg" });
		render(<ClassicyStartupScreen />);
		expect(screen.getByAltText("Classicy")).toHaveAttribute(
			"src",
			"boot-first.svg",
		);
		act(() => {
			registerClassicySystemArt("platinum", { startupLogo: "boot-later.svg" });
		});
		expect(screen.getByAltText("Classicy")).toHaveAttribute(
			"src",
			"boot-later.svg",
		);
	});

	it("renders a custom logo and wordmark when provided", () => {
		render(<ClassicyStartupScreen logo="/brand.svg" wordmark="Acme OS" />);
		const img = screen.getByAltText("Acme OS");
		expect(img).toHaveAttribute("src", "/brand.svg");
		expect(screen.getByText("Acme OS")).toBeInTheDocument();
		expect(screen.queryByText("Classicy")).not.toBeInTheDocument();
	});

	it("plays the ClassicyBoot chime on mount", () => {
		render(<ClassicyStartupScreen />);
		expect(mockPlayer).toHaveBeenCalledWith({
			type: "ClassicySoundPlay",
			sound: "ClassicyBoot",
		});
	});

	it("marks the session so the splash shows only once per session", () => {
		render(<ClassicyStartupScreen />);
		expect(sessionStorage.getItem("classicyStartupScreenShown")).toBe("true");
	});

	it("resetStartupScreenSession clears the key so the splash shows again", () => {
		sessionStorage.setItem("classicyStartupScreenShown", "true");
		resetStartupScreenSession();
		expect(sessionStorage.getItem("classicyStartupScreenShown")).toBeNull();
		const { container } = render(<ClassicyStartupScreen />);
		expect(
			container.querySelector(".classicyStartupScreen"),
		).toBeInTheDocument();
	});

	it("renders nothing when the session key is already set", () => {
		sessionStorage.setItem("classicyStartupScreenShown", "true");
		const { container } = render(<ClassicyStartupScreen />);
		expect(container.firstChild).toBeNull();
		expect(mockPlayer).not.toHaveBeenCalled();
	});

	it("unmounts itself after the default 4000ms duration", () => {
		const { container } = render(<ClassicyStartupScreen />);
		act(() => {
			vi.advanceTimersByTime(3900);
		});
		expect(
			container.querySelector(".classicyStartupScreen"),
		).toBeInTheDocument();
		act(() => {
			vi.advanceTimersByTime(200);
		});
		expect(container.querySelector(".classicyStartupScreen")).toBeNull();
	});

	it("honors a custom duration", () => {
		const { container } = render(<ClassicyStartupScreen duration={1000} />);
		act(() => {
			vi.advanceTimersByTime(1100);
		});
		expect(container.querySelector(".classicyStartupScreen")).toBeNull();
	});

	it("advances the progress bar as time elapses", () => {
		const { container } = render(<ClassicyStartupScreen />);
		act(() => {
			vi.advanceTimersByTime(2000);
		});
		const progress = container.querySelector("progress") as HTMLProgressElement;
		expect(progress.value).toBeGreaterThan(25);
		expect(progress.value).toBeLessThan(75);
	});

	it("centers the Starting Up label over the progress bar", () => {
		render(<ClassicyStartupScreen />);
		const label = screen.getByText("Starting Up…");
		expect(label.closest(".classicyLabelAlignCenter")).not.toBeNull();
	});
});

const extApp = (id: string, name: string): MockApp => ({
	id,
	name,
	icon: `/icons/${id}.png`,
	open: true,
	extension: true,
});

describe("ClassicyStartupScreen extension parade", () => {
	beforeEach(() => {
		sessionStorage.clear();
		mockApps.current = {};
		mockParadeIcons.current = [];
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("renders no parade row when no extensions are registered", () => {
		mockApps.current = {
			"Finder.app": { id: "Finder.app", name: "Finder", icon: "", open: true },
		};
		const { container } = render(<ClassicyStartupScreen />);
		expect(
			container.querySelector(".classicyStartupScreenExtensions"),
		).toBeNull();
	});

	it("reveals extension icons one at a time, paced by duration/(N+1)", () => {
		mockApps.current = {
			"AExt.app": extApp("AExt.app", "Alpha"),
			"BExt.app": extApp("BExt.app", "Beta"),
			"CExt.app": extApp("CExt.app", "Gamma"),
		};
		// duration 4000, N=3 → reveal interval 1000ms
		const { container } = render(<ClassicyStartupScreen />);
		const icons = () =>
			container.querySelectorAll(".classicyStartupScreenExtensions img").length;

		expect(icons()).toBe(0);
		act(() => {
			vi.advanceTimersByTime(950);
		});
		expect(icons()).toBe(0);
		act(() => {
			vi.advanceTimersByTime(100); // t=1050
		});
		expect(icons()).toBe(1);
		expect(screen.getByAltText("Alpha")).toBeInTheDocument();
		act(() => {
			vi.advanceTimersByTime(1000); // t=2050
		});
		expect(icons()).toBe(2);
		act(() => {
			vi.advanceTimersByTime(1000); // t=3050
		});
		expect(icons()).toBe(3);
		// splash still visible with the full parade before completion
		expect(
			container.querySelector(".classicyStartupScreen"),
		).toBeInTheDocument();
	});

	it("excludes non-extension apps from the parade", () => {
		mockApps.current = {
			"Finder.app": { id: "Finder.app", name: "Finder", icon: "", open: true },
			"AExt.app": extApp("AExt.app", "Alpha"),
		};
		// N=1 → interval 2000ms
		const { container } = render(<ClassicyStartupScreen />);
		act(() => {
			vi.advanceTimersByTime(3000);
		});
		const imgs = container.querySelectorAll(
			".classicyStartupScreenExtensions img",
		);
		expect(imgs).toHaveLength(1);
		expect(screen.getByAltText("Alpha")).toBeInTheDocument();
	});

	// Mac OS 8.5's Application Switcher shows no icon in its startup parade
	// (`platinum-85-startup-parade.png`): `bootIcon={false}` keeps an
	// extension out.
	it("excludes an extension kept out of the parade", () => {
		mockApps.current = {
			"AExt.app": extApp("AExt.app", "Alpha"),
			"Quiet.app": { ...extApp("Quiet.app", "Quiet"), noBootParade: true },
		};
		const { container } = render(<ClassicyStartupScreen />);
		act(() => {
			vi.advanceTimersByTime(3000);
		});
		expect(
			[
				...container.querySelectorAll(".classicyStartupScreenExtensions img"),
			].map((img) => img.getAttribute("alt")),
		).toEqual(["Alpha"]);
	});

	it("parades injected icons without any extension apps", () => {
		mockParadeIcons.current = [
			{ id: "brand", icon: "/brand.png", name: "Brand" },
		];
		render(<ClassicyStartupScreen duration={1000} />);
		act(() => {
			vi.advanceTimersByTime(600);
		});
		const img = screen.getByAltText("Brand");
		expect(img).toHaveAttribute("src", "/brand.png");
	});

	it("renders injected icons before extension icons", () => {
		mockParadeIcons.current = [
			{ id: "brand", icon: "/brand.png", name: "Brand" },
		];
		mockApps.current = {
			"ClockExt.app": {
				id: "ClockExt.app",
				name: "Clock",
				icon: "/clock.png",
				open: true,
				extension: true,
			},
		};
		const { container } = render(<ClassicyStartupScreen duration={1000} />);
		act(() => {
			vi.advanceTimersByTime(900);
		});
		const imgs = container.querySelectorAll(
			".classicyStartupScreenExtensions img",
		);
		expect(Array.from(imgs).map((img) => img.getAttribute("alt"))).toEqual([
			"Brand",
			"Clock",
		]);
	});

	it("uses the merged count for reveal timing", () => {
		mockParadeIcons.current = [
			{ id: "brand", icon: "/brand.png", name: "Brand" },
		];
		mockApps.current = {
			"ClockExt.app": {
				id: "ClockExt.app",
				name: "Clock",
				icon: "/clock.png",
				open: true,
				extension: true,
			},
		};
		render(<ClassicyStartupScreen duration={1000} />);
		// 2 icons → interval 1000/3 ≈ 333ms. At 400ms only the first shows.
		act(() => {
			vi.advanceTimersByTime(400);
		});
		expect(screen.getByAltText("Brand")).toBeInTheDocument();
		expect(screen.queryByAltText("Clock")).not.toBeInTheDocument();
	});

	it("falls back to an empty alt when an injected icon has no name", () => {
		mockParadeIcons.current = [{ id: "anon", icon: "/anon.png" }];
		const { container } = render(<ClassicyStartupScreen duration={1000} />);
		act(() => {
			vi.advanceTimersByTime(600);
		});
		const img = container.querySelector(".classicyStartupScreenExtensions img");
		expect(img).toHaveAttribute("src", "/anon.png");
		expect(img).toHaveAttribute("alt", "");
	});
});

// Owner ruling 2: the parade shows the active package's names and icons. The
// store keeps each entry's own identity; the override is resolved at render.
describe("ClassicyStartupScreen parade under a renaming package", () => {
	const LOCAL_PACKAGE_ID = "test-parade-rename";

	beforeEach(() => {
		sessionStorage.clear();
		mockApps.current = {};
		mockParadeIcons.current = [];
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
		activePackage.id = "platinum";
		unregisterClassicyAppearancePackage(LOCAL_PACKAGE_ID);
		unregisterClassicyAppearancePackage(TEST_RENAME_PACKAGE_ID);
	});

	const paradeImages = (container: HTMLElement) =>
		Array.from(
			container.querySelectorAll(".classicyStartupScreenExtensions img"),
		);

	it("titles an extension with its display name", () => {
		registerTestAppsPackage(LOCAL_PACKAGE_ID, {
			"X.app": { name: "Ex Display" },
		});
		activePackage.id = LOCAL_PACKAGE_ID;
		mockApps.current = { "X.app": extApp("X.app", "Ex") };
		const { container } = render(<ClassicyStartupScreen duration={1000} />);
		act(() => {
			vi.advanceTimersByTime(600);
		});
		const [img] = paradeImages(container);
		expect(img).toHaveAttribute("title", "Ex Display");
		expect(img).toHaveAttribute("alt", "Ex Display");
		expect(img).toHaveAttribute("src", "/icons/X.app.png");
	});

	it("shows the package's icon for an entry that follows its app's icon", () => {
		registerTestRenamePackage();
		activePackage.id = TEST_RENAME_PACKAGE_ID;
		mockParadeIcons.current = [
			{
				id: "MoviePlayer.app",
				icon: "/movie-player.png",
				name: "Movie Player",
				followsAppIcon: true,
			},
		];
		const { container } = render(<ClassicyStartupScreen duration={1000} />);
		act(() => {
			vi.advanceTimersByTime(600);
		});
		const [img] = paradeImages(container);
		expect(img).toHaveAttribute("src", TEST_RENAMED_ICON);
		expect(img).toHaveAttribute("title", "Media Player");
	});

	it("keeps an entry's own icon when it does not follow its app's icon", () => {
		registerTestRenamePackage();
		activePackage.id = TEST_RENAME_PACKAGE_ID;
		mockParadeIcons.current = [
			{
				id: "MoviePlayer.app",
				icon: "/own-boot-icon.png",
				name: "Movie Player",
			},
		];
		const { container } = render(<ClassicyStartupScreen duration={1000} />);
		act(() => {
			vi.advanceTimersByTime(600);
		});
		const [img] = paradeImages(container);
		expect(img).toHaveAttribute("src", "/own-boot-icon.png");
		expect(img).toHaveAttribute("title", "Media Player");
	});
});

describe("ClassicyStartupScreen under a package's own boot screen", () => {
	beforeEach(() => {
		sessionStorage.clear();
		mockPlayer.mockClear();
		mockApps.current = {
			"ext.app": {
				id: "ext.app",
				name: "Ext",
				icon: "ext.png",
				open: false,
				extension: true,
			},
		};
		mockParadeIcons.current = [];
		vi.useFakeTimers();
	});

	afterEach(() => {
		activePackage.id = "platinum";
		vi.useRealTimers();
	});

	it("draws the package's bootScreen alone: no panel, progress bar or parade", () => {
		registerClassicySystemArt("test-boot-screen", { bootScreen: "boot.gif" });
		activePackage.id = "test-boot-screen";
		const { container } = render(<ClassicyStartupScreen />);
		const root = container.querySelector(".classicyStartupScreen");
		expect(root).toHaveClass("classicyStartupScreenImage");
		expect(root).toHaveAttribute("role", "status");
		expect(root?.querySelector("img")).toHaveAttribute("src", "boot.gif");
		act(() => {
			vi.advanceTimersByTime(3000);
		});
		expect(
			container.querySelector(
				".classicyStartupScreenPanel, .classicyStartupScreenExtensions",
			),
		).toBeNull();
		expect(mockPlayer).toHaveBeenCalledWith({
			type: "ClassicySoundPlay",
			sound: "ClassicyBoot",
		});
		act(() => {
			vi.advanceTimersByTime(1100);
		});
		expect(container.querySelector(".classicyStartupScreen")).toBeNull();
	});

	it("keeps the panel and the parade under a package that registers none", () => {
		registerClassicySystemArt("test-boot-screen", { bootScreen: "boot.gif" });
		const { container } = render(<ClassicyStartupScreen />);
		act(() => {
			vi.advanceTimersByTime(3000);
		});
		expect(container.querySelector(".classicyStartupScreenImage")).toBeNull();
		expect(
			container.querySelector(".classicyStartupScreenPanel"),
		).toBeInTheDocument();
		expect(
			container.querySelector(".classicyStartupScreenExtensions img"),
		).toHaveAttribute("alt", "Ext");
	});
});
