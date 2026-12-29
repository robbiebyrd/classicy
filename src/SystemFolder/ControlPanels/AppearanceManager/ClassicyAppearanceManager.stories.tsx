// Registers Test Pack. The module imports Platinum first, so Platinum
// registers before it and stays first in the Packages list.

// Registers Platinum, whose look Test Pack borrows.
import { PLATINUM_APPEARANCE_PACKAGE_ID } from "@classicy/appearance-platinum";
import { TEST_PACK_ID } from "@sb/TestPackPackage";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	type ChangeEvent,
	type FC,
	type ReactNode,
	useCallback,
	useEffect,
	useMemo,
	useState,
} from "react";
import {
	useActiveClassicyAppearancePackage,
	useClassicyAppearancePackages,
} from "@/Appearance/ClassicyAppearancePackage";
import { getClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackageRegistry";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { resolveClassicyWallpaper } from "@/Appearance/ClassicyWallpaperIndex";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import type { ClassicyThemeTypography } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { ClassicyAppearanceManager } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager";
import { useColorsTab } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Colors";
import { useDesktopTab } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Desktop";
import { useFontsTab } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Fonts";
import { useMetricsTab } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Metrics";
import { useOptionsTab } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Options";
import { usePackagesTab } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Packages";
import { useSoundTab } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Sound";
import { useThemesTab } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManager.Themes";
import { APPEARANCE_MANAGER_APP_ID } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManagerManifest";
import {
	isCustomThemeActive,
	listClassicyPackageThemes,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyCustomTheme";
import { withPrimaryFontFamily } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyFontStack";
import type { ClassicyThemeColorFamilyChange } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeColorFamilies";
import type { ClassicyThemeColorChange } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeColorTargets";
import {
	downloadClassicyTheme,
	parseClassicyThemeFile,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeFile";
import { useClassicyThemeLinkCopy } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeLinkCopy.internal";
import type {
	ClassicyThemeMetricChange,
	ClassicyThemeMetricFamilyTarget,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetricTargets";
import {
	useAppManager,
	useAppManagerDispatch,
} from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import {
	classicyPackAlerts,
	resolveClassicyAlertSound,
} from "@/SystemFolder/ControlPanels/SoundManager/ClassicyAlertSounds";
import { useSoundDispatch } from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext";
import {
	playingClassicySoundPack,
	useClassicySoundPacks,
} from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundPacks";
import { ClassicyAlert } from "@/SystemFolder/SystemResources/Alert/ClassicyAlert";
import { ClassicyApp } from "@/SystemFolder/SystemResources/App/ClassicyApp";
import { resolveClassicyScrollArrows } from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows";
import type { TabIndividual } from "@/SystemFolder/SystemResources/Tabs/ClassicyTabs";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";

const APP_NAME = "Appearance Manager";
// The tab windows' own app. ClassicyDesktop already mounts the control panels,
// so opening AppearanceManager.app would open the real panel beside the tab.
const TAB_STORY_APP_ID = "AppearanceManagerTabStory.app";

// Test Pack, the second Appearance Package these stories switch to, is
// registered by @sb/TestPackPackage (imported above).

// ---------------------------------------------------------------------------
// One window per tab: the tab's content in a stand-alone window, so each tab
// renders on its own without the tab strip.
// ---------------------------------------------------------------------------

const useAppearanceIcon = (): string =>
	useClassicyAsset("icons", "controlPanels.appearanceManager.app") ?? "";

/** Opens an app (a ClassicyApp's children render only while it is open). */
const useOpenApp = (id: string, icon: string) => {
	const dispatch = useAppManagerDispatch();
	useEffect(() => {
		dispatch({ type: "ClassicyAppOpen", app: { id, name: APP_NAME, icon } });
	}, [dispatch, id, icon]);
};

const AppearanceTabWindow: FC<{
	/** Window id suffix, e.g. `themes` → `story_themes`. */
	id: string;
	tab: TabIndividual;
	/** Rendered inside the app, after the window (e.g. an alert). */
	children?: ReactNode;
}> = ({ id, tab, children }) => {
	const icon = useAppearanceIcon();
	useOpenApp(TAB_STORY_APP_ID, icon);
	return (
		<ClassicyApp
			id={TAB_STORY_APP_ID}
			name={APP_NAME}
			icon={icon}
			showDesktopIcon={false}
			showInApplicationsFolder={false}
		>
			<ClassicyWindow
				id={`story_${id}`}
				appId={TAB_STORY_APP_ID}
				title={`Appearance: ${tab.title}`}
				icon={icon}
				resizable={false}
				zoomable={false}
				collapsable={false}
				scrollable={false}
				initialSize={[480, 0]}
				initialPosition={[120, 60]}
			>
				<div className={"classicyAppearanceManagerContent"}>{tab.children}</div>
			</ClassicyWindow>
			{children}
		</ClassicyApp>
	);
};

const useAppearance = () =>
	useAppManager((state) => state.System.Manager.Appearance);

const ThemesTabStory = () => {
	const appearance = useAppearance();
	const doubleClickTitleToCollapse = useAppManager(
		(state) => state.System.Manager.Desktop?.doubleClickTitleToCollapse,
	);
	const uiScale = useAppManager(
		(state) => state.System.Manager.Desktop?.uiScale ?? 1,
	);
	const dispatch = useAppManagerDispatch();
	const activePackage = useActiveClassicyAppearancePackage();
	const layout = useClassicyAppearanceLayout();
	// As the panel builds it: the active theme is listed even when it belongs
	// to another package, so the pop-up is never blank (J-R22).
	const themesList = useMemo(() => {
		const themes = listClassicyPackageThemes(appearance, activePackage);
		if (!themes.some((t) => t.id === appearance.activeTheme.id))
			themes.push(appearance.activeTheme);
		return themes.map((t) => ({ value: t.id, label: t.name }));
	}, [appearance, activePackage]);
	// Save Theme… and Load Theme… as the panel does them
	// (ClassicyAppearanceManager.tsx): a failure shows a stop alert, and a
	// theme file for another installed package switches to that package
	// before the import, so the active theme and the active look agree (J-R4).
	const [themeFileError, setThemeFileError] = useState<{
		label: string;
		message: string;
	} | null>(null);
	const saveTheme = useCallback(() => {
		const result = downloadClassicyTheme(
			useAppManager.getState().System.Manager.Appearance.activeTheme,
		);
		if (!result.ok)
			setThemeFileError({
				label: "The theme could not be saved.",
				message: result.error,
			});
	}, []);
	const loadThemeFile = useCallback(
		async (file: File) => {
			const label = `“${file.name}” could not be loaded.`;
			let text: string;
			try {
				text = await file.text();
			} catch {
				setThemeFileError({ label, message: "The file could not be read." });
				return;
			}
			const result = parseClassicyThemeFile(text);
			if (!result.ok) {
				setThemeFileError({ label, message: result.error });
				return;
			}
			const themePackage = result.theme.package;
			if (
				themePackage !== activePackage.id &&
				getClassicyAppearancePackage(themePackage)
			)
				dispatch({
					type: "ClassicyDesktopChangeAppearancePackage",
					packageId: themePackage,
				});
			dispatch({ type: "ClassicyDesktopImportTheme", theme: result.theme });
		},
		[dispatch, activePackage.id],
	);
	// Copy Theme Link as the panel has it: offered because the decorator's
	// desktop opens theme links (`themeLinks`).
	const reportThemeLinkError = useCallback(
		(label: string, message: string) => setThemeFileError({ label, message }),
		[],
	);
	const themeLinkCopy = useClassicyThemeLinkCopy(
		appearance.activeTheme,
		reportThemeLinkError,
		true,
	);
	const tab = useThemesTab({
		packageIcon: activePackage.icon,
		packageName: activePackage.name,
		themesList,
		switchTheme: (e: ChangeEvent<HTMLSelectElement>) =>
			dispatch({
				type: "ClassicyDesktopChangeTheme",
				activeTheme: e.currentTarget.value,
			}),
		activeThemeId: appearance.activeTheme.id,
		scrollArrows: resolveClassicyScrollArrows(appearance, layout),
		scrollArrowLayouts: layout.scrollBar?.arrows ?? ["single"],
		setScrollArrows: (arrows) =>
			dispatch({ type: "ClassicyDesktopSetScrollArrows", arrows }),
		doubleClickTitleToCollapse: doubleClickTitleToCollapse !== false,
		toggleDoubleClickTitleToCollapse: (checked: boolean) =>
			dispatch({
				type: "ClassicyDesktopSetDoubleClickTitleToCollapse",
				doubleClickTitleToCollapse: checked,
			}),
		uiScale,
		setUiScale: (scale: number) =>
			dispatch({ type: "ClassicyDesktopChangeUiScale", uiScale: scale }),
		saveTheme,
		loadThemeFile,
		copyThemeLink: themeLinkCopy?.copy,
		copiedThemeName: themeLinkCopy?.copiedThemeName ?? null,
	});
	return (
		<AppearanceTabWindow id="themes" tab={tab}>
			{themeFileError && (
				<ClassicyAlert
					id={"AppearanceManagerTabStory_theme_file_alert"}
					appId={TAB_STORY_APP_ID}
					alertType={"stop"}
					label={themeFileError.label}
					message={themeFileError.message}
					onClose={() => setThemeFileError(null)}
				/>
			)}
		</AppearanceTabWindow>
	);
};

const PackagesTabStory = () => {
	const dispatch = useAppManagerDispatch();
	const changePackage = useCallback(
		(packageId: string) =>
			dispatch({ type: "ClassicyDesktopChangeAppearancePackage", packageId }),
		[dispatch],
	);
	const tab = usePackagesTab({
		packages: useClassicyAppearancePackages(),
		activePackageId: useActiveClassicyAppearancePackage().id,
		changePackage,
	});
	return <AppearanceTabWindow id="packages" tab={tab} />;
};

const OptionsTabStory = () => {
	const appearance = useAppearance();
	const dispatch = useAppManagerDispatch();
	// The story switches to Test Pack, whose two families render as two
	// small groups of spinners (Platinum's six families would fill the
	// tab). On unmount it switches back (if Test Pack is still active), so a
	// non-desktop story opened next in this iframe, whose frame keeps the
	// store, renders under Platinum.
	useEffect(() => {
		dispatch({
			type: "ClassicyDesktopChangeAppearancePackage",
			packageId: TEST_PACK_ID,
		});
		return () => {
			if (
				useAppManager.getState().System.Manager.Appearance.packageId ===
				TEST_PACK_ID
			)
				dispatch({
					type: "ClassicyDesktopChangeAppearancePackage",
					packageId: PLATINUM_APPEARANCE_PACKAGE_ID,
				});
		};
	}, [dispatch]);
	const changeMetric = useCallback(
		(target: ClassicyThemeMetricFamilyTarget, value: number) =>
			dispatch({ type: "ClassicyDesktopChangeMetric", ...target, value }),
		[dispatch],
	);
	const tab = useOptionsTab({
		pkg: useActiveClassicyAppearancePackage(),
		theme: appearance.activeTheme,
		editingCustomTheme: isCustomThemeActive(appearance),
		changeMetric,
	});
	return <AppearanceTabWindow id="options" tab={tab} />;
};

const DesktopTabStory = () => {
	const { desktop } = useAppearance().activeTheme;
	const dispatch = useAppManagerDispatch();
	const tab = useDesktopTab({
		// As the Appearance Manager does: "" for no picture (the picker reads
		// None).
		bg: resolveClassicyWallpaper(desktop.backgroundImage),
		bgPosition: desktop.backgroundPosition,
		bgRepeat: desktop.backgroundRepeat,
		bgSize: desktop.backgroundSize,
		changeBackground: (e) =>
			dispatch({
				type: "ClassicyDesktopChangeBackground",
				backgroundImage: e.target.value,
			}),
		setBackgroundURL: (e) =>
			dispatch({
				type: "ClassicyDesktopChangeBackground",
				backgroundImage: e.target.value,
			}),
		alignBackground: (e) =>
			dispatch({
				type: "ClassicyDesktopChangeBackgroundPosition",
				backgroundPosition: e.target.value,
			}),
		repeatBackground: (e) =>
			dispatch({
				type: "ClassicyDesktopChangeBackgroundRepeat",
				backgroundRepeat: e.target.value,
			}),
		backgroundSize: (e) =>
			dispatch({
				type: "ClassicyDesktopChangeBackgroundSize",
				backgroundSize: e.target.value,
			}),
	});
	return <AppearanceTabWindow id="desktop" tab={tab} />;
};

const ColorsTabStory = () => {
	const appearance = useAppearance();
	const dispatch = useAppManagerDispatch();
	const changeColor = useCallback(
		(change: ClassicyThemeColorChange | ClassicyThemeColorFamilyChange) =>
			dispatch({ type: "ClassicyDesktopChangeColor", ...change }),
		[dispatch],
	);
	const tab = useColorsTab({
		theme: appearance.activeTheme,
		editingCustomTheme: isCustomThemeActive(appearance),
		changeColor,
		appId: TAB_STORY_APP_ID,
		colorFamilies: useClassicyAppearancePackages().find(
			(pkg) => pkg.id === (appearance.activeTheme.package ?? "platinum"),
		)?.colorFamilies,
	});
	return <AppearanceTabWindow id="colors" tab={tab} />;
};

const FontsTabStory = () => {
	const { typography } = useAppearance().activeTheme;
	const dispatch = useAppManagerDispatch();
	const tab = useFontsTab({
		typography,
		changeFont: (fontType: string, family: string) => {
			const current = typography[fontType as keyof ClassicyThemeTypography];
			dispatch({
				type: "ClassicyDesktopChangeFont",
				fontType,
				font: withPrimaryFontFamily(
					typeof current === "string" ? current : "",
					family,
				),
			});
		},
		changeFontSize: (fontType: string, fontSize: number) =>
			dispatch({ type: "ClassicyDesktopChangeFontSize", fontType, fontSize }),
	});
	return <AppearanceTabWindow id="fonts" tab={tab} />;
};

const MetricsTabStory = () => {
	const appearance = useAppearance();
	const dispatch = useAppManagerDispatch();
	const changeMetric = useCallback(
		(change: ClassicyThemeMetricChange) =>
			dispatch({ type: "ClassicyDesktopChangeMetric", ...change }),
		[dispatch],
	);
	const tab = useMetricsTab({
		theme: appearance.activeTheme,
		editingCustomTheme: isCustomThemeActive(appearance),
		changeMetric,
	});
	return <AppearanceTabWindow id="metrics" tab={tab} />;
};

const SoundTabStory = () => {
	const appearance = useAppearance();
	const dispatch = useAppManagerDispatch();
	const player = useSoundDispatch();
	const activePackageId = useActiveClassicyAppearancePackage().id;
	const registeredSoundPacks = useClassicySoundPacks();
	const soundPack = appearance.activeTheme.sound.pack;
	// The pack the Sound tab offers alerts from, as the control panel reads it.
	const playingPack = playingClassicySoundPack(registeredSoundPacks, soundPack);
	const soundPacks = useMemo(
		() =>
			registeredSoundPacks
				.filter(
					(pack) =>
						pack.packageId === undefined ||
						pack.packageId === activePackageId ||
						pack.id === soundPack,
				)
				.map(({ id, name }) => ({ id, name })),
		[registeredSoundPacks, activePackageId, soundPack],
	);
	const tab = useSoundTab({
		soundPacks,
		soundPack,
		changeSoundPack: (e) =>
			dispatch({
				type: "ClassicyDesktopChangeAppearanceOption",
				path: "sound.pack",
				value: e.target.value,
			}),
		alerts: [...classicyPackAlerts(playingPack)],
		alertSound:
			(playingPack
				? resolveClassicyAlertSound(playingPack, appearance.alertSound)
				: appearance.alertSound) ?? "",
		changeAlertSound: (e) => {
			dispatch({
				type: "ClassicyDesktopChangeAlertSound",
				alertSound: e.target.value,
			});
			player({ type: "ClassicySoundPlayInterrupt", sound: e.target.value });
		},
		alertVolume: appearance.alertVolume ?? 100,
		changeAlertVolume: (alertVolume: number) =>
			dispatch({ type: "ClassicyDesktopChangeAlertVolume", alertVolume }),
		previewAlertVolume: (alertVolume: number) => {
			player({ type: "ClassicySoundSetAlertVolume", alertVolume });
			player({ type: "ClassicyAlertSound" });
		},
	});
	return <AppearanceTabWindow id="sound" tab={tab} />;
};

/** The whole control panel, opened as a user would open it. ClassicyDesktop
 * mounts it (with the other control panels), so the story only opens it. */
const AppearancePanel: FC = () => {
	useOpenApp(APPEARANCE_MANAGER_APP_ID, useAppearanceIcon());
	return null;
};

/**
 * The Appearance control panel: where a person switches Appearance Packages
 * and themes, and edits the desktop picture, colors, fonts, sizes and sounds.
 * Each tab has a story.
 *
 * The first edit to a built-in theme makes a Custom copy of it, so the
 * built-in themes never change.
 */
const meta = {
	title: "System/AppearanceManager",
	component: ClassicyAppearanceManager,
	parameters: {
		layout: "fullscreen",
		classicy: { desktop: true },
		docs: { story: { inline: false, height: "600px" } },
	},
} satisfies Meta<typeof ClassicyAppearanceManager>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The Appearance Manager control panel: eight tabs (Themes, Packages,
 * Options, Desktop, Colors, Fonts, Metrics, Sound) in the compact tab strip,
 * which scrolls sideways when they overflow the 480 px window. Every edit
 * dispatches for real; the first edit on a built-in theme forks its
 * package's "Custom" theme.
 */
export const Panel: Story = {
	render: () => <AppearancePanel />,
};

/**
 * Themes: the active Appearance Package's presets and custom themes, the
 * scrolling options, Save Theme… / Load Theme…, and Copy Theme Link (the
 * story's desktop opens theme links: open the copied link, this story's iframe
 * address, to be asked to add the theme).
 *
 * Load Theme… with a file for a package that is not installed, or one that
 * does not parse, is refused before anything is dispatched, with the reason in
 * a stop alert. A file for another installed package (Test Pack, say) switches
 * to that package before the theme is imported.
 */
export const Themes: Story = {
	render: () => <ThemesTabStory />,
};

/**
 * Packages: every registered Appearance Package with its built-in theme count, and
 * each package's seven theme colors. Picking one dispatches
 * `ClassicyDesktopChangeAppearancePackage { packageId }`, which keeps the
 * user's custom themes. Test Pack is registered by this story file.
 */
export const Packages: Story = {
	render: () => <PackagesTabStory />,
};

/**
 * Options: the active package's knobs, one group per family. This story
 * switches to Test Pack (two small families). Edits dispatch
 * `ClassicyDesktopChangeMetric { family, key, value }`, clamped to the
 * knob's range within 0–512.
 */
export const Options: Story = {
	render: () => <OptionsTabStory />,
};

/** Desktop: the wallpaper picker (read from the wallpaper registry) and its
 * position, tiling and size. */
export const Desktop: Story = {
	render: () => <DesktopTabStory />,
};

/** Colors: the 28 editable theme colors (`CLASSICY_THEME_COLOR_TARGETS`). */
export const Colors: Story = {
	render: () => <ColorsTabStory />,
};

/** Fonts: a family and size per typography slot, read from the font
 * registry. */
export const Fonts: Story = {
	render: () => <FontsTabStory />,
};

/** Metrics: the 20 core layout metrics (`CLASSICY_THEME_METRIC_TARGETS`) in
 * five groups. Edits dispatch `ClassicyDesktopChangeMetric { metricKey,
 * value }`. */
export const Metrics: Story = {
	render: () => <MetricsTabStory />,
};

/** Sound: the sound pack (shared packs and the active package's own), the
 * alert sound and the alert volume. */
export const Sound: Story = {
	render: () => <SoundTabStory />,
};
