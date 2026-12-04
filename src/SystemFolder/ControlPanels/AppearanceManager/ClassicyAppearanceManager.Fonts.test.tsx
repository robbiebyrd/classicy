import { act } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
	fireEvent,
	render,
	renderHook,
	screen,
	userEvent,
} from "@/__tests__/test-utils";
import "@/__tests__/withPlatinum";
import "../../../../packages/appearance/platinum/src/assets/platinumAssets";
import { registerClassicyFonts } from "@/Appearance/ClassicyAssetRegistry";
import {
	type ClassicyThemeTypography,
	getTheme,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { useFontsTab } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Fonts";
import {
	CLASSICY_THEME_FONT_SIZE_MAX,
	CLASSICY_THEME_FONT_SIZE_MIN,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeFontSizes";

const defaultTypography = getTheme("default").typography;

type HostProps = {
	typography?: ClassicyThemeTypography;
	changeFont?: (fontType: string, font: string) => void;
	changeFontSize?: (fontType: string, size: number) => void;
	appleGuideBodySize?: number;
	appleGuideBody?: string;
	packageId?: string;
};

const Host = ({
	typography = defaultTypography,
	changeFont = vi.fn(),
	changeFontSize = vi.fn(),
	appleGuideBodySize,
	appleGuideBody,
	packageId,
}: HostProps) => {
	const tab = useFontsTab({
		typography,
		changeFont,
		changeFontSize,
		...(appleGuideBodySize === undefined ? {} : { appleGuideBodySize }),
		...(appleGuideBody === undefined ? {} : { appleGuideBody }),
		...(packageId === undefined ? {} : { packageId }),
	});
	return <div>{tab.children}</div>;
};

// Rows render in this order: System, Small System, Header, Monospaced, Digital.
const ROWS = ["ui", "body", "header", "mono", "digital"] as const;
// Platinum's themes name an Apple Guide body family too: one more row.
const GUIDE_ROWS = 1;
const menu = (key: (typeof ROWS)[number]) =>
	screen.getAllByRole("combobox")[ROWS.indexOf(key)];

describe("useFontsTab", () => {
	it("is titled 'Fonts'", () => {
		const { result } = renderHook(() =>
			useFontsTab({
				typography: defaultTypography,
				changeFont: vi.fn(),
				changeFontSize: vi.fn(),
			}),
		);
		expect(result.current.title).toBe("Fonts");
	});

	it("shows the primary family of each of the default theme's stacks", () => {
		render(<Host />);
		expect(menu("ui")).toHaveTextContent("Charcoal");
		expect(menu("body")).toHaveTextContent("Geneva");
		expect(menu("header")).toHaveTextContent("AppleGaramond");
		expect(menu("mono")).toHaveTextContent("Monaco");
		expect(menu("digital")).toHaveTextContent("Digital");
	});

	it("follows the stored stack when it changes", () => {
		const { rerender } = render(<Host />);
		rerender(
			<Host
				typography={{
					...defaultTypography,
					ui: '"Geneva", "Charcoal", "ChicagoFLF", sans-serif',
				}}
			/>,
		);
		expect(menu("ui")).toHaveTextContent("Geneva");
	});

	it("shows 'Custom' for a family outside the list", () => {
		render(
			<Host
				typography={{ ...defaultTypography, header: '"Helvetica", serif' }}
			/>,
		);
		expect(menu("header")).toHaveTextContent("Custom");
	});

	it("calls changeFont('ui', 'Geneva') when Geneva is picked for the System Font", async () => {
		const changeFont = vi.fn();
		const user = userEvent.setup();
		render(<Host changeFont={changeFont} />);
		await user.click(menu("ui"));
		await user.click(screen.getByRole("option", { name: "Geneva" }));
		expect(changeFont).toHaveBeenCalledExactlyOnceWith("ui", "Geneva");
	});

	it.each([
		["body", "Charcoal", "Charcoal"],
		["header", "Monaco", "Monaco"],
		["mono", "ChicagoFLF", "ChicagoFLF"],
		["digital", "Geneva", "Geneva"],
		["mono", "Digital", "VCR OSD Mono"],
	] as const)("routes the %s menu's %s choice to changeFont", async (key, label, value) => {
		const changeFont = vi.fn();
		const user = userEvent.setup();
		render(<Host changeFont={changeFont} />);
		await user.click(menu(key));
		await user.click(screen.getByRole("option", { name: label }));
		expect(changeFont).toHaveBeenCalledExactlyOnceWith(key, value);
	});

	it("lists the registered font families in registration order with the Digital label", async () => {
		const user = userEvent.setup();
		render(<Host />);
		await user.click(menu("ui"));
		const options = screen.getAllByRole("option");
		expect(options.map((o) => o.textContent?.replace(/^✓/, ""))).toEqual([
			"Charcoal",
			"ChicagoFLF",
			"Geneva",
			"AppleGaramond",
			"Monaco",
			"Digital",
		]);
	});

	it("a family registered after mount appears", async () => {
		const changeFont = vi.fn();
		const user = userEvent.setup();
		render(<Host changeFont={changeFont} />);
		act(() =>
			registerClassicyFonts("platinum", [
				{ family: "Espy Sans", src: "espy.woff2" },
			]),
		);
		await user.click(menu("ui"));
		await user.click(screen.getByRole("option", { name: "Espy Sans" }));
		expect(changeFont).toHaveBeenCalledExactlyOnceWith("ui", "Espy Sans");
	});

	it("lists registered font families", async () => {
		// Registered before render; runs after the registration-order test,
		// since registrations outlive a test.
		registerClassicyFonts("platinum", [
			{ family: "TestFace", src: "data:font/woff2;base64,AA==" },
		]);
		const user = userEvent.setup();
		render(<Host />);
		for (const key of ROWS) {
			await user.click(menu(key));
			const option = screen.getByRole("option", { name: "TestFace" });
			expect(option).toBeInTheDocument();
			await user.keyboard("{Escape}");
		}
	});
});

// Story 0099-rlc: the size fields use the shared font-size bounds, and a typed
// size is reported clamped to them, as the field shows it.
describe("useFontsTab — font sizes", () => {
	const SIZE_KEYS = [
		"uiSize",
		"bodySize",
		"headerSize",
		"monoSize",
		"digitalSize",
	] as const;
	const sizeField = (key: (typeof SIZE_KEYS)[number]) =>
		document.getElementById(key) as HTMLInputElement;

	it.each(SIZE_KEYS)("reports a typed %s as typed when in range", (key) => {
		const changeFontSize = vi.fn();
		render(<Host changeFontSize={changeFontSize} />);
		fireEvent.change(sizeField(key), { target: { value: "18" } });
		expect(changeFontSize).toHaveBeenCalledExactlyOnceWith(key, 18);
	});

	it.each([
		["500", CLASSICY_THEME_FONT_SIZE_MAX],
		["73", CLASSICY_THEME_FONT_SIZE_MAX],
		["7", CLASSICY_THEME_FONT_SIZE_MIN],
		["-1", CLASSICY_THEME_FONT_SIZE_MIN],
	])("reports a typed %s clamped to %s once committed, never as typed", (typed, expected) => {
		const changeFontSize = vi.fn();
		render(<Host changeFontSize={changeFontSize} />);
		fireEvent.change(sizeField("uiSize"), { target: { value: typed } });
		// Out of range, it is the field's text until the field is left (final
		// review, finding 8: each keystroke redrew the desktop).
		expect(changeFontSize).not.toHaveBeenCalled();
		fireEvent.blur(sizeField("uiSize"));
		expect(changeFontSize).toHaveBeenCalledExactlyOnceWith("uiSize", expected);
		expect(sizeField("uiSize").value).toBe(String(expected));
	});
});

// Review r0 Important 8: a theme that names its small UI text's family
// (`typography.uiSmall`, System 7's Geneva) shows it in a last row, with no
// size of its own (the `uiText` knobs set it); a theme without it
// shows no such row.
describe("useFontsTab — the small UI font", () => {
	it("shows no row for a theme without typography.uiSmall", () => {
		render(<Host />);
		expect(screen.queryByText("Small UI Font")).toBeNull();
		expect(screen.getAllByRole("combobox")).toHaveLength(
			ROWS.length + GUIDE_ROWS,
		);
	});

	it("shows and changes typography.uiSmall when the theme has it", async () => {
		const changeFont = vi.fn();
		render(
			<Host
				typography={{ ...defaultTypography, uiSmall: '"Geneva", sans-serif' }}
				changeFont={changeFont}
			/>,
		);
		expect(screen.getByText("Small UI Font")).toBeInTheDocument();
		const menus = screen.getAllByRole("combobox");
		expect(menus).toHaveLength(ROWS.length + 1 + GUIDE_ROWS);
		expect(menus[ROWS.length]).toHaveTextContent("Geneva");
	});
});

// Owner ruling 3 (2026-12-03): the Apple Guide body family is
// `classicyThemeAppleGuideBody`'s: the theme's `typography.appleGuideBody`,
// else its own registered package's default (Platinum's Classicy Schoolbook
// 12). While that names a family the tab shows it in its own row, which also
// offers the strikes drawn at the guide's body size; when neither names one
// (System 7's themes) there is no such row. Given neither, the hook resolves
// both from the theme's package (`packageId`, else the active package's), as
// the Manager does (final review, finding 6: a host passing only the
// documented props got a "Custom" pop-up, or no row for a custom theme
// forked before the field existed).
describe("useFontsTab — the Apple Guide font", () => {
	const withoutGuide = (): ClassicyThemeTypography => {
		const typography = { ...defaultTypography };
		delete typography.appleGuideBody;
		return typography;
	};

	it("shows no row for a theme whose field and package name no guide face", () => {
		render(
			<Host typography={withoutGuide()} packageId={"no-guide-face-package"} />,
		);
		expect(screen.queryByText("Apple Guide Font")).toBeNull();
		expect(screen.getAllByRole("combobox")).toHaveLength(ROWS.length);
	});

	it("shows Platinum's Classicy Schoolbook 12, offered at the guide's size, and changes it", async () => {
		const changeFont = vi.fn();
		render(<Host changeFont={changeFont} appleGuideBodySize={12} />);
		expect(screen.getByText("Apple Guide Font")).toBeInTheDocument();
		const menus = screen.getAllByRole("combobox");
		expect(menus).toHaveLength(ROWS.length + 1);
		const guide = menus[ROWS.length];
		expect(guide).toHaveTextContent("Classicy Schoolbook 12");
		await userEvent.click(guide);
		const offered = screen
			.getAllByRole("option")
			.map((option) => option.textContent);
		expect(offered).toContain("Classicy Schoolbook 12");
		expect(offered).toContain("Geneva");
		// Only strikes drawn at the guide's size: Geneva 10 is not one.
		expect(offered).not.toContain("Geneva 10");
		await userEvent.click(screen.getByRole("option", { name: "Geneva" }));
		expect(changeFont).toHaveBeenCalledWith("appleGuideBody", "Geneva");
	});

	// A custom theme forked before Platinum named its guide face has no
	// field: the family it draws in (`appleGuideBody`, its package's default)
	// is what the row shows and selects. The Manager's own wiring is pinned
	// in ClassicyAppearanceManager.appleGuideFont.test.tsx.
	it("shows the family passed for a theme without the field", async () => {
		const changeFont = vi.fn();
		render(
			<Host
				typography={withoutGuide()}
				changeFont={changeFont}
				appleGuideBodySize={12}
				appleGuideBody={'"Classicy Schoolbook 12", serif'}
			/>,
		);
		expect(screen.getByText("Apple Guide Font")).toBeInTheDocument();
		const guide = screen.getAllByRole("combobox")[ROWS.length];
		expect(guide).toHaveTextContent("Classicy Schoolbook 12");
		await userEvent.click(guide);
		await userEvent.click(screen.getByRole("option", { name: "Geneva" }));
		expect(changeFont).toHaveBeenCalledWith("appleGuideBody", "Geneva");
	});

	it("given only the documented props, resolves Platinum's face and size, offering and selecting its strike", async () => {
		render(<Host />);
		const guide = screen.getAllByRole("combobox")[ROWS.length];
		expect(guide).toHaveTextContent("Classicy Schoolbook 12");
		expect(guide).not.toHaveTextContent("Custom");
		await userEvent.click(guide);
		expect(
			screen.getAllByRole("option").map((option) => option.textContent),
		).toContain("Classicy Schoolbook 12");
	});

	it("given only the documented props, shows the package's face for a theme without the field", () => {
		render(<Host typography={withoutGuide()} />);
		expect(screen.getByText("Apple Guide Font")).toBeInTheDocument();
		const guide = screen.getAllByRole("combobox")[ROWS.length];
		expect(guide).toHaveTextContent("Classicy Schoolbook 12");
	});

	it("offers no strike in the other rows", async () => {
		render(<Host appleGuideBodySize={12} />);
		await userEvent.click(menu("body"));
		for (const option of screen.queryAllByRole("option"))
			expect(option.textContent).not.toMatch(/\s\d+$/);
	});
});

// Mac OS 8.5's "Smooth all fonts on screen" (its Fonts tab, the Mac OS
// Default theme's box clear, Size 12 dimmed).
describe("useFontsTab: font smoothing", () => {
	it("offers no pixel strike in the font menus", () => {
		render(<Host />);
		expect(menu("ui")).not.toHaveTextContent("Charcoal 12");
		for (const option of screen.queryAllByRole("option"))
			expect(option.textContent).not.toMatch(/\s\d+$/);
	});

	it("shows the box clear and the size 12, dimmed, then dispatches a change", async () => {
		const { useAppManager } = await import(
			"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils"
		);
		const { rerender } = render(<Host />);
		const box = screen.getByRole("checkbox", {
			name: "Smooth all fonts on screen",
		});
		expect(box).not.toBeChecked();
		const size = document.getElementById("smoothFontsSize") as HTMLInputElement;
		expect(size.value).toBe("12");
		expect(size).toBeDisabled();
		await userEvent.click(box);
		const typography =
			useAppManager.getState().System.Manager.Appearance.activeTheme.typography;
		expect(typography.smoothFonts).toBe(true);
		rerender(<Host typography={typography} />);
		expect(
			document.getElementById("smoothFontsSize") as HTMLInputElement,
		).not.toBeDisabled();
	});

	describe("under System 7", () => {
		// Loading the package is the slow part (about 3 s alone, more under
		// a loaded suite): done once, before the case, under its own limit,
		// so the case itself runs well inside vitest's 5 s (finding 8).
		beforeAll(async () => {
			await import("@classicy/appearance-system7");
		}, 30_000);

		it("offers no smoothing while System 7 draws, whose chrome does not follow it", async () => {
			const { dispatch } = await import(
				"@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils"
			);
			act(() =>
				dispatch({
					type: "ClassicyDesktopChangeAppearancePackage",
					packageId: "system7",
				}),
			);
			try {
				render(<Host />);
				expect(
					screen.queryByRole("checkbox", {
						name: "Smooth all fonts on screen",
					}),
				).toBeNull();
				expect(document.getElementById("smoothFontsSize")).toBeNull();
			} finally {
				act(() =>
					dispatch({
						type: "ClassicyDesktopChangeAppearancePackage",
						packageId: "platinum",
					}),
				);
			}
		});
	});
});

// A package's own fonts (`typography.families`: Windows 98's caption, menu,
// message box and icon fonts) are rows of their own after the core ones,
// labeled by the package (`fontFamilies`), a size beside each that has one;
// a theme without them (Platinum's) shows none.
describe("useFontsTab — the package's fonts", () => {
	const families = {
		caption: { font: "Arial, sans-serif", size: 12, weight: 700 },
		icon: { font: '"Geneva", sans-serif', weight: 400 },
	};
	const labels = {
		caption: { label: "Active title bar" },
		icon: { label: "Icon" },
	};

	it("shows no package font row for a theme without families", () => {
		render(<Host />);
		expect(screen.queryByText("Active title bar")).toBeNull();
		expect(screen.getAllByRole("combobox")).toHaveLength(
			ROWS.length + GUIDE_ROWS,
		);
	});

	it("lists each family under its label and reports its family and size", () => {
		const changeFamilyFont = vi.fn();
		const changeFamilyFontSize = vi.fn();
		const PackageHost = () => {
			const tab = useFontsTab({
				typography: { ...defaultTypography, families },
				changeFont: vi.fn(),
				changeFontSize: vi.fn(),
				fontFamilies: labels,
				changeFamilyFont,
				changeFamilyFontSize,
			});
			return <div>{tab.children}</div>;
		};
		const { container } = render(<PackageHost />);
		expect(screen.getByText("Active title bar")).toBeInTheDocument();
		expect(screen.getByText("Icon")).toBeInTheDocument();
		const menus = screen.getAllByRole("combobox");
		expect(menus).toHaveLength(ROWS.length + GUIDE_ROWS + 2);
		expect(menus[ROWS.length + GUIDE_ROWS + 1]).toHaveTextContent("Geneva");
		// The caption has a size; the icon's is the Desktop tab's.
		const captionSize = container.querySelector<HTMLInputElement>(
			"#family-caption-size",
		);
		expect(captionSize?.value).toBe("12");
		expect(container.querySelector("#family-icon-size")).toBeNull();
		if (captionSize) fireEvent.change(captionSize, { target: { value: "16" } });
		expect(changeFamilyFontSize).toHaveBeenCalledExactlyOnceWith("caption", 16);
	});
});
