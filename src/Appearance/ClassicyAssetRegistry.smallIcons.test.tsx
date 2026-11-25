// Small icon images (plan 0018-dbd 1.2): an icon tree leaf may be
// `{ src, small }`; a render at the small-icon size draws `small`, every other
// render (and every plain-string leaf) draws `src`.
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
} from "@testing-library/react";
import { produce } from "immer";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../../packages/appearance/platinum/src/assets/sounds/platinum";
import {
	type ClassicyAppearancePackage,
	registerClassicyAppearancePackage,
	resetClassicyAppearancePackagesForTests,
} from "@/Appearance/ClassicyAppearancePackage";
import {
	CLASSICY_SMALL_ICON_SIZE,
	registerClassicyAssets,
	resetClassicyAssets,
	resolveClassicyAsset,
	resolveClassicyIcon,
	resolveClassicyIconImage,
	useClassicyAssetTree,
	useClassicyIconImage,
} from "@/Appearance/ClassicyAssetRegistry";
import {
	type ClassicyTheme,
	getTheme,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { DefaultAppManagerState } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManager";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyBevelButton } from "@/SystemFolder/SystemResources/BevelButton/ClassicyBevelButton";
import { ClassicyControlLabel } from "@/SystemFolder/SystemResources/ControlLabel/ClassicyControlLabel";
import { ClassicyDesktopIcon } from "@/SystemFolder/SystemResources/Desktop/ClassicyDesktopIcon";
import { ClassicyMenuBarExtension } from "@/SystemFolder/SystemResources/Desktop/MenuBar/ClassicyMenuBarExtension";
import { ClassicyIcon } from "@/SystemFolder/SystemResources/Icon/ClassicyIcon";
import { ClassicyListBox } from "@/SystemFolder/SystemResources/ListBox/ClassicyListBox";
import {
	type ClassicyLogEntry,
	registerClassicyLogSink,
	unregisterClassicyLogSink,
} from "@/SystemFolder/SystemResources/Log/ClassicyLog";
import { ClassicyMenu } from "@/SystemFolder/SystemResources/Menu/ClassicyMenu";
import { ClassicyPopUpMenu } from "@/SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenu";
import { ClassicyWindowTitleBar } from "@/SystemFolder/SystemResources/Window/ClassicyWindowTitleBar";

const stub = (id: string): ClassicyAppearancePackage => ({
	id,
	name: id,
	css: "",
	defaults: { ...getTheme("default"), package: id },
	layout: {
		window: { growBoxCorner: "bottom-right" },
		menuBar: { placement: "screen" },
		desktop: { iconGridOrigin: "top-right" },
	},
});

const activate = (packageId: string, assetVariant?: string) =>
	act(() => {
		const theme: ClassicyTheme = {
			...getTheme("default"),
			id: `${packageId}-${assetVariant ?? "base"}`,
			package: packageId,
		};
		if (assetVariant !== undefined) theme.assetVariant = assetVariant;
		useAppManager.setState((state) =>
			produce(state, (draft) => {
				draft.System.Manager.Appearance.packageId = packageId;
				draft.System.Manager.Appearance.activeTheme = theme;
			}),
		);
	});

const SINK = "small-icons-test";
let entries: ClassicyLogEntry[] = [];

beforeEach(() => {
	resetClassicyAssets();
	resetClassicyAppearancePackagesForTests();
	useAppManager.setState(DefaultAppManagerState, true);
	entries = [];
	vi.spyOn(console, "warn").mockImplementation(() => {});
	registerClassicyLogSink({ id: SINK, onLog: (e) => entries.push(e) });
	registerClassicyAppearancePackage(stub("platinum"));
	registerClassicyAppearancePackage(stub("sys7"));
	registerClassicyAssets("icons", "platinum", { plain: "/plain.png" });
	registerClassicyAssets("icons", "sys7", {
		folder: { src: "/folder.png", small: "/folder-16.png" },
		doc: { src: "/doc.png" },
		plain: "/sys7-plain.png",
	});
	registerClassicyAssets(
		"icons",
		"sys7",
		{ folder: { src: "/bw-folder.png", small: "/bw-folder-16.png" } },
		{ variant: "bw" },
	);
	activate("sys7");
});

afterEach(() => {
	cleanup();
	unregisterClassicyLogSink(SINK);
	vi.restoreAllMocks();
	resetClassicyAssets();
	resetClassicyAppearancePackagesForTests();
});

describe("icon leaves with a small image", () => {
	it("resolves src for the plain lookup and both images for the icon lookup", () => {
		expect(resolveClassicyAsset("icons", "folder")).toBe("/folder.png");
		expect(resolveClassicyIcon("folder")).toEqual({
			src: "/folder.png",
			small: "/folder-16.png",
		});
		expect(resolveClassicyIcon("doc")).toEqual({ src: "/doc.png" });
		expect(resolveClassicyIcon("plain")).toEqual({ src: "/sys7-plain.png" });
	});

	it("draws small at the small-icon size or less, src above it", () => {
		expect(CLASSICY_SMALL_ICON_SIZE).toBe(16);
		expect(resolveClassicyIconImage("/folder.png", 16)).toBe("/folder-16.png");
		expect(resolveClassicyIconImage("/folder.png", 12)).toBe("/folder-16.png");
		expect(resolveClassicyIconImage("/folder.png", true)).toBe(
			"/folder-16.png",
		);
		expect(resolveClassicyIconImage("/folder.png", 17)).toBe("/folder.png");
		expect(resolveClassicyIconImage("/folder.png", 32)).toBe("/folder.png");
	});

	it("scales a leaf with no small image, and an unregistered URL", () => {
		expect(resolveClassicyIconImage("/doc.png", 16)).toBe("/doc.png");
		expect(resolveClassicyIconImage("/sys7-plain.png", 16)).toBe(
			"/sys7-plain.png",
		);
		expect(resolveClassicyIconImage("/elsewhere.png", 16)).toBe(
			"/elsewhere.png",
		);
	});

	it("survives a deep merge: a later registration of a sibling keeps small", () => {
		registerClassicyAssets("icons", "sys7", { other: "/other.png" });
		registerClassicyAssets("icons", "sys7", {
			folder: { src: "/folder.png", small: "/folder-16-b.png" },
		});
		expect(resolveClassicyIcon("folder")?.small).toBe("/folder-16-b.png");
		expect(resolveClassicyIcon("doc")?.src).toBe("/doc.png");
		const tree = renderTree();
		expect(Object.keys(tree).sort()).toEqual(
			expect.arrayContaining(["doc", "folder", "other", "plain"]),
		);
	});

	it("a plain string replaces a leaf and drops its small image", () => {
		registerClassicyAssets("icons", "sys7", { folder: "/flat.png" });
		expect(resolveClassicyIcon("folder")).toEqual({ src: "/flat.png" });
		expect(resolveClassicyIconImage("/folder.png", 16)).toBe("/folder.png");
	});

	it("a variant tree's leaves carry small too", () => {
		activate("sys7", "bw");
		expect(resolveClassicyAsset("icons", "folder")).toBe("/bw-folder.png");
		expect(resolveClassicyIcon("folder")).toEqual({
			src: "/bw-folder.png",
			small: "/bw-folder-16.png",
		});
		expect(resolveClassicyIconImage("/bw-folder.png", 16)).toBe(
			"/bw-folder-16.png",
		);
		// The base tree's image is not in the active (bw) icon set.
		expect(resolveClassicyIconImage("/folder.png", 16)).toBe("/folder.png");
		activate("sys7");
		expect(resolveClassicyIconImage("/folder.png", 16)).toBe("/folder-16.png");
	});

	it("a variant plain string over a base leaf has no small image", () => {
		registerClassicyAssets(
			"icons",
			"sys7",
			{ doc: { src: "/bw-doc.png", small: "/bw-doc-16.png" } },
			{ variant: "bw" },
		);
		registerClassicyAssets(
			"icons",
			"sys7",
			{ folder: "/bw-flat.png" },
			{
				variant: "bw",
			},
		);
		activate("sys7", "bw");
		expect(resolveClassicyIcon("folder")).toEqual({ src: "/bw-flat.png" });
		expect(resolveClassicyIcon("doc")?.small).toBe("/bw-doc-16.png");
	});

	it("refuses an unsafe small image but keeps the leaf's src", () => {
		registerClassicyAssets("icons", "sys7", {
			bad: { src: "/ok.png", small: 'x".png' },
			worse: { src: "javascript:alert(1)", small: "/s.png" },
		});
		expect(resolveClassicyIcon("bad")).toEqual({ src: "/ok.png" });
		expect(resolveClassicyIcon("worse")).toBeUndefined();
		expect(entries.filter((e) => e.level === "warn")).toHaveLength(2);
	});

	it("reads an icon namespace holding only src and small as one leaf", () => {
		// The `{ src, small? }` form is recognized by its keys alone, so an
		// icon namespace whose only icons are named `src` (and `small`) is a
		// leaf; one more key keeps it a namespace.
		registerClassicyAssets("icons", "sys7", {
			lone: { src: "/lone.png" },
			pair: { src: "/pair.png", small: "/pair-16.png" },
			ns: { src: "/ns-src.png", other: "/ns-other.png" },
		});
		expect(resolveClassicyIcon("lone")).toEqual({ src: "/lone.png" });
		expect(resolveClassicyAsset("icons", "lone.src")).toBeUndefined();
		expect(resolveClassicyIcon("pair")).toEqual({
			src: "/pair.png",
			small: "/pair-16.png",
		});
		expect(resolveClassicyAsset("icons", "ns")).toBeUndefined();
		expect(resolveClassicyAsset("icons", "ns.src")).toBe("/ns-src.png");
		expect(resolveClassicyAsset("icons", "ns.other")).toBe("/ns-other.png");
	});

	it("takes the object form for icons only", () => {
		registerClassicyAssets("systemArt", "sys7", {
			x: { src: "/art.png" },
		} as never);
		expect(resolveClassicyAsset("systemArt", "x.src", "sys7")).toBe("/art.png");
		expect(resolveClassicyAsset("systemArt", "x", "sys7")).toBeUndefined();
	});
});

const renderTree = () => {
	let seen: Record<string, unknown> = {};
	const Probe = () => {
		seen = useClassicyAssetTree("icons");
		return null;
	};
	render(createElement(Probe));
	return seen;
};

describe("components draw the right image", () => {
	it("ClassicyIcon: small at 16 px, src at 32 px and at the default size", () => {
		const { rerender } = render(
			<ClassicyIcon appId="T.app" name="Folder" icon="/folder.png" size={16} />,
		);
		expect(screen.getByRole("img").getAttribute("src")).toBe("/folder-16.png");
		rerender(
			<ClassicyIcon appId="T.app" name="Folder" icon="/folder.png" size={32} />,
		);
		expect(screen.getByRole("img").getAttribute("src")).toBe("/folder.png");
		rerender(<ClassicyIcon appId="T.app" name="Folder" icon="/folder.png" />);
		expect(screen.getByRole("img").getAttribute("src")).toBe("/folder.png");
	});

	it("ClassicyIcon: a plain-string leaf scales as today", () => {
		render(
			<ClassicyIcon
				appId="T.app"
				name="Plain"
				icon="/sys7-plain.png"
				size={16}
			/>,
		);
		expect(screen.getByRole("img").getAttribute("src")).toBe("/sys7-plain.png");
	});

	it("ClassicyIcon follows a late registration", () => {
		render(
			<ClassicyIcon appId="T.app" name="Folder" icon="/folder.png" size={16} />,
		);
		expect(screen.getByRole("img").getAttribute("src")).toBe("/folder-16.png");
		act(() => {
			registerClassicyAssets("icons", "sys7", {
				folder: { src: "/folder.png", small: "/late-16.png" },
			});
		});
		expect(screen.getByRole("img").getAttribute("src")).toBe("/late-16.png");
	});

	it("a hook reads small for a CSS-sized surface", () => {
		const Probe = () => <i data-src={useClassicyIconImage("/folder.png")} />;
		const { container } = render(<Probe />);
		expect(container.querySelector("i")?.getAttribute("data-src")).toBe(
			"/folder-16.png",
		);
	});

	it("menu items draw small; a string-prop icon with no leaf is unchanged", () => {
		render(
			<ClassicyMenu
				name="M"
				menuItems={[
					{ id: "a", title: "A", icon: "/folder.png" },
					{ id: "b", title: "B", icon: "/not-registered.png" },
				]}
			/>,
		);
		expect(screen.getByAltText("A").getAttribute("src")).toBe("/folder-16.png");
		expect(screen.getByAltText("B").getAttribute("src")).toBe(
			"/not-registered.png",
		);
	});

	it("control labels draw small only for a small icon", () => {
		const { rerender } = render(
			<ClassicyControlLabel label="L" icon="/folder.png" iconSize="sm" />,
		);
		expect(screen.getByAltText("L").getAttribute("src")).toBe("/folder-16.png");
		rerender(<ClassicyControlLabel label="L" icon="/folder.png" />);
		expect(screen.getByAltText("L").getAttribute("src")).toBe("/folder.png");
	});
});

describe("bevel button icons", () => {
	it("iconSmall picks the image only: it never sizes the icon", () => {
		const { container, rerender } = render(
			<ClassicyBevelButton icon="/folder.png" iconSmall />,
		);
		const icon = () =>
			container.querySelector(".classicyBevelButtonIcon") as HTMLElement;
		const drawn = () => ({
			className: icon().className,
			style: icon().getAttribute("style"),
			width: icon().getAttribute("width"),
			height: icon().getAttribute("height"),
			root: container.firstElementChild?.className,
		});
		const small = drawn();
		rerender(<ClassicyBevelButton icon="/folder.png" />);
		expect(drawn()).toEqual(small);
		expect(small.style).toBeNull();
	});

	it("draw small only when the surface says it is small", () => {
		const { container, rerender } = render(
			<ClassicyBevelButton icon="/folder.png" iconSmall />,
		);
		expect(
			container.querySelector(".classicyBevelButtonIcon")?.getAttribute("src"),
		).toBe("/folder-16.png");
		rerender(<ClassicyBevelButton icon="/folder.png" />);
		expect(
			container.querySelector(".classicyBevelButtonIcon")?.getAttribute("src"),
		).toBe("/folder.png");
	});
});

describe("other small surfaces", () => {
	it("list box options draw small", () => {
		render(
			<ClassicyListBox
				id="lb"
				options={[{ value: "a", label: "A", icon: "/folder.png" }]}
			/>,
		);
		expect(
			document.querySelector(".classicyListBoxOptionIcon")?.getAttribute("src"),
		).toBe("/folder-16.png");
	});

	it("pop-up menu options draw small", () => {
		render(
			<ClassicyPopUpMenu
				id="pm"
				selected="a"
				options={[{ value: "a", label: "A", icon: "/folder.png" }]}
			/>,
		);
		fireEvent.click(screen.getByRole("combobox"));
		expect(
			document
				.querySelector(".classicyPopUpMenuListItemIcon")
				?.getAttribute("src"),
		).toBe("/folder-16.png");
	});

	it("the window title bar's proxy icon draws small", () => {
		render(<ClassicyWindowTitleBar title="T" icon="/folder.png" />);
		expect(screen.getByAltText("T").getAttribute("src")).toBe("/folder-16.png");
	});

	it("a title bar with no icon draws no proxy icon", () => {
		// Mac OS 8.5 draws a proxy only for a window that represents an item.
		const { container } = render(<ClassicyWindowTitleBar title="T" />);
		expect(screen.queryByAltText("T")).toBeNull();
		expect(container.querySelector(".classicyWindowIcon")).toBeNull();
	});

	it("menu bar extension icons draw small", () => {
		const region = document.createElement("div");
		region.id = "classicyDesktopMenuExtensions";
		document.body.append(region);
		render(<ClassicyMenuBarExtension id="x" icon="/folder.png" title="Ext" />);
		expect(screen.getByAltText("Ext").getAttribute("src")).toBe(
			"/folder-16.png",
		);
		region.remove();
	});

	it("ClassicyIcon without size follows the theme's desktop icon size", () => {
		const setDesktopIconSize = (n: number) =>
			act(() => {
				useAppManager.setState((state) =>
					produce(state, (draft) => {
						draft.System.Manager.Appearance.activeTheme.desktop.iconSize = n;
					}),
				);
			});
		render(<ClassicyIcon appId="T.app" name="Folder" icon="/folder.png" />);
		expect(screen.getByRole("img").getAttribute("src")).toBe("/folder.png");
		setDesktopIconSize(16);
		expect(screen.getByRole("img").getAttribute("src")).toBe("/folder-16.png");
	});
});

describe("desktop icons", () => {
	const setDesktopIconSize = (n: number) =>
		act(() => {
			useAppManager.setState((state) =>
				produce(state, (draft) => {
					draft.System.Manager.Appearance.activeTheme.desktop.iconSize = n;
				}),
			);
		});
	const image = () =>
		document.querySelector(".classicyDesktopIconMask img") as HTMLElement;
	const mask = () =>
		(
			document.querySelector(".classicyDesktopIconMaskOuter") as HTMLElement
		).style.getPropertyValue("--classicy-icon-mask");

	it("draw the small image at a theme icon size of 16 px or less", () => {
		setDesktopIconSize(16);
		render(
			<ClassicyDesktopIcon
				appId="Folder.app"
				appName="Folder"
				icon="/folder.png"
			/>,
		);
		expect(image().getAttribute("src")).toBe("/folder-16.png");
		expect(mask()).toBe('url("/folder-16.png")');
		setDesktopIconSize(12);
		expect(image().getAttribute("src")).toBe("/folder-16.png");
	});

	it("draw src above 16 px, and follow a size change", () => {
		render(
			<ClassicyDesktopIcon
				appId="Folder.app"
				appName="Folder"
				icon="/folder.png"
			/>,
		);
		expect(image().getAttribute("src")).toBe("/folder.png");
		expect(mask()).toBe('url("/folder.png")');
		setDesktopIconSize(17);
		expect(image().getAttribute("src")).toBe("/folder.png");
		setDesktopIconSize(16);
		expect(image().getAttribute("src")).toBe("/folder-16.png");
		expect(mask()).toBe('url("/folder-16.png")');
	});

	it("scale a plain-string leaf at 16 px", () => {
		setDesktopIconSize(16);
		render(
			<ClassicyDesktopIcon appId="Doc.app" appName="Doc" icon="/doc.png" />,
		);
		expect(image().getAttribute("src")).toBe("/doc.png");
	});
});

describe("two leaves sharing one src", () => {
	const warnings = () =>
		entries.filter((e) => e.level === "warn" && /small images/.test(e.message));

	it("a leaf without small shares the small of the same src", () => {
		registerClassicyAssets("icons", "sys7", {
			a: { src: "/shared.png", small: "/shared-16.png" },
			b: { src: "/shared.png" },
		});
		expect(resolveClassicyIconImage("/shared.png", 16)).toBe("/shared-16.png");
		expect(warnings()).toHaveLength(0);
	});

	it("within one tree the first key wins, with one warning per src", () => {
		registerClassicyAssets("icons", "sys7", {
			a: { src: "/shared.png", small: "/first-16.png" },
			b: { src: "/shared.png", small: "/second-16.png" },
			c: { src: "/shared.png", small: "/third-16.png" },
		});
		expect(resolveClassicyIconImage("/shared.png", 16)).toBe("/first-16.png");
		resolveClassicyIconImage("/shared.png", 16);
		expect(warnings()).toHaveLength(1);
		// It names the keys, not the image (a production build may inline a
		// multi-kilobyte `data:` URI).
		expect(warnings()[0].message).toContain('"a"');
		expect(warnings()[0].message).toContain('"b"');
		expect(warnings()[0].message).not.toContain("/shared.png");
	});

	it("the variant tree beats the package's, which beats the default package's", () => {
		registerClassicyAssets("icons", "platinum", {
			p: { src: "/shared.png", small: "/default-16.png" },
		});
		registerClassicyAssets("icons", "sys7", {
			q: { src: "/shared.png", small: "/package-16.png" },
		});
		expect(resolveClassicyIconImage("/shared.png", 16)).toBe("/package-16.png");
		registerClassicyAssets(
			"icons",
			"sys7",
			{ r: { src: "/shared.png", small: "/variant-16.png" } },
			{ variant: "bw" },
		);
		activate("sys7", "bw");
		expect(resolveClassicyIconImage("/shared.png", 16)).toBe("/variant-16.png");
		expect(warnings()).toHaveLength(1);
	});
});
