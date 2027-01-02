import {
	CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID,
	type ClassicyScrollArrows,
} from "@/Appearance/ClassicyAppearanceDefaults";
import {
	useActiveClassicyAppearancePackage,
	useClassicyAppearancePackages,
} from "@/Appearance/ClassicyAppearancePackage";
import { getClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackageRegistry";
import { useClassicyAppIdentity } from "@/Appearance/ClassicyAppIdentity";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { resolveClassicyWallpaper } from "@/Appearance/ClassicyWallpaperIndex";
import { useClassicyAppearanceLayout } from "@/Appearance/useClassicyAppearanceLayout";
import "./ClassicyAppearanceManager.scss";
import "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceControlStripModule";
import {
	type ChangeEvent,
	type FC as FunctionalComponent,
	startTransition,
	useCallback,
	useMemo,
	useState,
} from "react";
import {
	type ClassicyTheme,
	type ClassicyThemeMeasurements,
	type ClassicyThemeTypography,
	classicyThemeAppleGuideBody,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import {
	APPEARANCE_MANAGER_APP_ID,
	APPEARANCE_MANAGER_TABS_KEY,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearanceManagerManifest";
import {
	isCustomThemeActive,
	listClassicyPackageThemes,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyCustomTheme";
import type { ClassicyThemeColorFamilyChange } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeColorFamilies";
import type { ClassicyThemeColorChange } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeColorTargets";
import {
	classicyThemeFileAccept,
	downloadClassicyTheme,
	isClassicyForeignThemeFile,
	parseClassicyForeignThemeFile,
	parseClassicyThemeFile,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeFile";
import { useClassicyThemeLinkCopy } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeLinkCopy.internal";
import { classicyThemeMeasurementDefaults } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyThemeMetrics";
import type {
	ClassicyThemeMetricChange,
	ClassicyThemeMetricFamilyChange,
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
import {
	useClassicyAboutMenu,
	useClassicyEditMenu,
	useClassicyWindowClose,
} from "@/SystemFolder/SystemResources/App/ClassicyAppMenuHooks";
import {
	closeWindowMenuItemHelper,
	quitAppHelper,
} from "@/SystemFolder/SystemResources/App/ClassicyAppUtils";
import { ClassicyButton } from "@/SystemFolder/SystemResources/Button/ClassicyButton";
import { useClassicyBundledAccessKeys } from "@/SystemFolder/SystemResources/Keyboard/ClassicyAccessKeys.internal";
import { useClassicyMenuItemShortcuts } from "@/SystemFolder/SystemResources/Menu/useClassicyMenuItemShortcut";
import { resolveClassicyScrollArrows } from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArrows";
import { ClassicyTabs } from "@/SystemFolder/SystemResources/Tabs/ClassicyTabs";
import { useClassicySessionTab } from "@/SystemFolder/SystemResources/Tabs/useClassicySessionTab";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import { useColorsTab } from "./ClassicyAppearanceManager.Colors";
import {
	isClassicyBackgroundPictureUrl,
	useDesktopTab,
} from "./ClassicyAppearanceManager.Desktop";
import { useFontsTab } from "./ClassicyAppearanceManager.Fonts";
import { useMetricsTab } from "./ClassicyAppearanceManager.Metrics";
import { useOptionsTab } from "./ClassicyAppearanceManager.Options";
import { usePackagesTab } from "./ClassicyAppearanceManager.Packages";
import { useSoundTab } from "./ClassicyAppearanceManager.Sound";
import { useThemesTab } from "./ClassicyAppearanceManager.Themes";
import { withPrimaryFontFamily } from "./ClassicyFontStack";

const APP_ID = APPEARANCE_MANAGER_APP_ID;
const APP_NAME = "Appearance Manager";
const WINDOW_ID = "AppearanceManager_1";
const THEME_FILE_ALERT_ID = "AppearanceManager_theme_file_alert";
/** A package that names no arrow layout draws one arrow at each end. */
const ONE_SCROLL_ARROW_LAYOUT: readonly ClassicyScrollArrows[] = ["single"];

export const ClassicyAppearanceManager: FunctionalComponent = () => {
	const appIcon =
		useClassicyAsset("icons", "controlPanels.appearanceManager.app") ?? "";
	const appearanceState = useAppManager(
			(state) => state.System.Manager.Appearance,
		),
		// Lives on the Desktop slice (ClassicyWindow reads it from there).
		doubleClickTitleToCollapse = useAppManager(
			(state) => state.System.Manager.Desktop?.doubleClickTitleToCollapse,
		),
		// The whole-interface scale (#365); the desktop root reads it too.
		uiScale = useAppManager(
			(state) => state.System.Manager.Desktop?.uiScale ?? 1,
		),
		desktopEventDispatch = useAppManagerDispatch(),
		player = useSoundDispatch();

	// Display only: the app's id, record, stored menus and Quit keep APP_NAME
	// and appIcon; the menu bars title the About item at render (K-R8).
	const identity = useClassicyAppIdentity(APP_ID, {
		name: APP_NAME,
		icon: appIcon,
	});
	const { aboutMenuItem, aboutWindow } = useClassicyAboutMenu(
		APP_ID,
		APP_NAME,
		appIcon,
	);
	// The menus' access keys under a package that has them (WIG Appendix B
	// Table B.5: File F, About A, Close C, Help H; Quit unmarked).
	const ak = useClassicyBundledAccessKeys();
	// The user's own Close and Quit keys under a package that lets them be
	// edited (`keyboard.editableShortcuts`; WIG Ch.4 "Shortcut Keys", p.27).
	const shortcut = useClassicyMenuItemShortcuts();
	const windowClose = useClassicyWindowClose(APP_ID);
	const editMenu = useClassicyEditMenu(APP_ID);
	// Themes hold a registered wallpaper by filename; the preview and the
	// picker want the URL it resolves to: "" for a color-only theme, or any
	// picture that draws none, which the picker names None. Derived from the
	// store on every render (never seeded into local state) so a theme switch
	// or a background change from elsewhere is reflected immediately.
	const bg = resolveClassicyWallpaper(
		appearanceState.activeTheme.desktop.backgroundImage,
		appearanceState.activeTheme.package,
	);

	const packages = useClassicyAppearancePackages();
	const activePackage = useActiveClassicyAppearancePackage();
	const layout = useClassicyAppearanceLayout();

	// The active package's built-ins (defaults and presets) and host-loaded
	// themes, then the user's custom themes of that package (e.g. "Custom") —
	// plus the active theme when it is not among them (a theme of another
	// package), so the pop-up always shows the current choice, as the Sound
	// tab does for packs (J-R22).
	const { id: activeThemeId, name: activeThemeName } =
		appearanceState.activeTheme;
	const themesList = useMemo(() => {
		const themes = listClassicyPackageThemes(
			{
				availableThemes: appearanceState.availableThemes,
				customThemes: appearanceState.customThemes,
			},
			activePackage,
		).map((a: ClassicyTheme) => ({ value: a.id, label: a.name }));
		if (!themes.some((t) => t.value === activeThemeId))
			themes.push({ value: activeThemeId, label: activeThemeName });
		return themes;
	}, [
		appearanceState.availableThemes,
		appearanceState.customThemes,
		activePackage,
		activeThemeId,
		activeThemeName,
	]);

	// Packs shared by every package, and the active package's own — plus the
	// active theme's pack when it belongs to another package, so the pop-up
	// always shows the current choice.
	const registeredSoundPacks = useClassicySoundPacks();
	const currentSoundPack = appearanceState.activeTheme.sound.pack;
	const soundPacks = useMemo(
		() =>
			registeredSoundPacks
				.filter(
					(pack) =>
						pack.packageId === undefined ||
						pack.packageId === activePackage.id ||
						pack.id === currentSoundPack,
				)
				.map(({ id, name }) => ({ id, name })),
		[registeredSoundPacks, activePackage.id, currentSoundPack],
	);

	// Why a theme file could not be saved or loaded, shown in a stop alert.
	const [themeFileError, setThemeFileError] = useState<{
		label: string;
		message: string;
	} | null>(null);

	// Saves the ACTIVE theme — a built-in or a custom one — as a theme file.
	const saveTheme = useCallback(() => {
		const result = downloadClassicyTheme(
			useAppManager.getState().System.Manager.Appearance.activeTheme,
		);
		if (!result.ok) {
			setThemeFileError({
				label: "The theme could not be saved.",
				message: result.error,
			});
		}
	}, []);

	// Copy Theme Link (only while a desktop opens theme links): the active
	// theme as a link, on the clipboard; a failure shows the same alert.
	const reportThemeLinkError = useCallback(
		(label: string, message: string) => setThemeFileError({ label, message }),
		[],
	);
	const panelOpen = useAppManager(
		(s) => !!s.System.Manager.Applications.apps[APP_ID]?.open,
	);
	const themeLinkCopy = useClassicyThemeLinkCopy(
		appearanceState.activeTheme,
		reportThemeLinkError,
		panelOpen,
	);

	const loadThemeFile = useCallback(
		async (file: File) => {
			let text: string;
			try {
				text = await file.text();
			} catch {
				setThemeFileError({
					label: `“${file.name}” could not be loaded.`,
					message: "The file could not be read.",
				});
				return;
			}
			// Another system's theme file (Windows 98's `.theme`) goes through
			// the active package's importer; anything else is a Classicy theme
			// file. Either way the theme is validated the same way.
			const importer = activePackage.themeFileImporter;
			const result =
				importer && isClassicyForeignThemeFile(file.name, importer)
					? parseClassicyForeignThemeFile(text, file.name, importer)
					: parseClassicyThemeFile(text);
			if (!result.ok) {
				setThemeFileError({
					label: `“${file.name}” could not be loaded.`,
					message: result.error,
				});
				return;
			}
			// A theme made for another installed package switches to that
			// package first, so the active theme and the active look agree.
			// (parseClassicyThemeFile has already refused an uninstalled one.)
			const themePackage = result.theme.package;
			if (
				themePackage !== activePackage.id &&
				getClassicyAppearancePackage(themePackage)
			) {
				desktopEventDispatch({
					type: "ClassicyDesktopChangeAppearancePackage",
					packageId: themePackage,
				});
			}
			// The reducer re-validates the theme, gives it a unique id and name,
			// adds it to the custom themes and makes it the active theme, which
			// selects it in the theme pop-up.
			desktopEventDispatch({
				type: "ClassicyDesktopImportTheme",
				theme: result.theme,
			});
		},
		[desktopEventDispatch, activePackage.id, activePackage.themeFileImporter],
	);

	const switchTheme = useCallback(
		(e: ChangeEvent<HTMLSelectElement>) => {
			const themeId = e.currentTarget.value;
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopChangeTheme",
					activeTheme: themeId,
				});
			});
		},
		[desktopEventDispatch],
	);

	const setScrollArrows = useCallback(
		(arrows: ClassicyScrollArrows) => {
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopSetScrollArrows",
					arrows,
				});
			});
		},
		[desktopEventDispatch],
	);

	const toggleDoubleClickTitleToCollapse = useCallback(
		(checked: boolean) => {
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopSetDoubleClickTitleToCollapse",
					doubleClickTitleToCollapse: checked,
				});
			});
		},
		[desktopEventDispatch],
	);

	const setUiScale = useCallback(
		(scale: number) => {
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopChangeUiScale",
					uiScale: scale,
				});
			});
		},
		[desktopEventDispatch],
	);

	const changeBackground = useCallback(
		(e: ChangeEvent<HTMLSelectElement>) => {
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopChangeBackground",
					backgroundImage: e.target.value,
				});
			});
		},
		[desktopEventDispatch],
	);

	const setBackgroundURL = useCallback(
		(e: ChangeEvent<HTMLInputElement>) => {
			if (isClassicyBackgroundPictureUrl(e.target.value)) {
				startTransition(() => {
					desktopEventDispatch({
						type: "ClassicyDesktopChangeBackground",
						backgroundImage: e.target.value,
					});
				});
			}
		},
		[desktopEventDispatch],
	);

	const alignBackground = useCallback(
		(e: ChangeEvent<HTMLSelectElement>) => {
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopChangeBackgroundPosition",
					backgroundPosition: e.target.value,
				});
			});
		},
		[desktopEventDispatch],
	);

	const repeatBackground = useCallback(
		(e: ChangeEvent<HTMLSelectElement>) => {
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopChangeBackgroundRepeat",
					backgroundRepeat: e.target.value,
				});
			});
		},
		[desktopEventDispatch],
	);

	const backgroundSize = useCallback(
		(e: ChangeEvent<HTMLSelectElement>) => {
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopChangeBackgroundSize",
					backgroundSize: e.target.value,
				});
			});
		},
		[desktopEventDispatch],
	);

	const typography = appearanceState.activeTheme.typography;
	const changeFont = useCallback(
		(fontType: string, family: string) => {
			// The menus offer bare family names; the theme stores a full CSS
			// stack. Put the chosen family first and keep the rest of the
			// current stack as fallbacks.
			const current = typography[fontType as keyof ClassicyThemeTypography];
			const font = withPrimaryFontFamily(
				typeof current === "string" ? current : "",
				family,
			);
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopChangeFont",
					fontType,
					font,
				});
			});
		},
		[desktopEventDispatch, typography],
	);

	// A package font (`typography.families.<name>`), as the core fonts: the
	// chosen family first, the rest of its stack kept as fallbacks.
	const changeFamilyFont = useCallback(
		(name: string, family: string) => {
			const current = typography.families?.[name]?.font;
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopChangeFont",
					family: name,
					font: withPrimaryFontFamily(current ?? "", family),
				});
			});
		},
		[desktopEventDispatch, typography],
	);

	const changeFamilyFontSize = useCallback(
		(name: string, size: number) => {
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopChangeFontSize",
					family: name,
					fontSize: size,
				});
			});
		},
		[desktopEventDispatch],
	);

	const changeColor = useCallback(
		(change: ClassicyThemeColorChange | ClassicyThemeColorFamilyChange) => {
			startTransition(() => {
				desktopEventDispatch({ type: "ClassicyDesktopChangeColor", ...change });
			});
		},
		[desktopEventDispatch],
	);

	const changeMetric = useCallback(
		(change: ClassicyThemeMetricChange | ClassicyThemeMetricFamilyChange) => {
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopChangeMetric",
					...change,
				});
			});
		},
		[desktopEventDispatch],
	);

	// A package knob (Options tab): the family form of ChangeMetric.
	const changeKnob = useCallback(
		(target: ClassicyThemeMetricFamilyTarget, value: number) =>
			changeMetric({ ...target, value }),
		[changeMetric],
	);

	const changePackage = useCallback(
		(packageId: string) => {
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopChangeAppearancePackage",
					packageId,
				});
			});
		},
		[desktopEventDispatch],
	);

	const changeSoundPack = useCallback(
		(e: ChangeEvent<HTMLSelectElement>) => {
			const value = e.target.value;
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopChangeAppearanceOption",
					path: "sound.pack",
					value,
				});
			});
		},
		[desktopEventDispatch],
	);

	const changeAlertSound = useCallback(
		(e: ChangeEvent<HTMLSelectElement>) => {
			const value = e.target.value;
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopChangeAlertSound",
					alertSound: value,
				});
			});
			// Audition the chosen sound immediately (Mac OS 8 Sound control panel).
			player({ type: "ClassicySoundPlayInterrupt", sound: value });
		},
		[desktopEventDispatch, player],
	);

	const changeAlertVolume = useCallback(
		(alertVolume: number) => {
			desktopEventDispatch({
				type: "ClassicyDesktopChangeAlertVolume",
				alertVolume,
			});
		},
		[desktopEventDispatch],
	);

	// Audition the alert at the committed level, as the Volume slider in the
	// Sound control panel does. The level is handed to the sound state directly
	// (ahead of the store→sound bridge) so the preview never plays at the
	// previous level.
	const previewAlertVolume = useCallback(
		(alertVolume: number) => {
			player({ type: "ClassicySoundSetAlertVolume", alertVolume });
			player({ type: "ClassicyAlertSound" });
		},
		[player],
	);

	const changeFontSize = useCallback(
		(fontType: string, size: number) => {
			startTransition(() => {
				desktopEventDispatch({
					type: "ClassicyDesktopChangeFontSize",
					fontType,
					fontSize: size,
				});
			});
		},
		[desktopEventDispatch],
	);
	const quitApp = () => {
		desktopEventDispatch(quitAppHelper(APP_ID, APP_NAME, appIcon));
	};

	// Mac OS 8 HIG control-panel menu bar (audit ch. 6 §35): Apple / File / Edit.
	//
	// The About entry published here is discovery data for the desktop menu bar
	// (HIG #209): ClassicyDesktopMenuBar hoists it into the Apple menu as
	// "About <name>" and strips it from this menu before rendering, so it never
	// shows under File — but it must stay published or the Apple menu loses it.
	//
	// A divider is an item with id "spacer"; ClassicyMenu keys dividers by
	// position, so a menu may hold any number of them.
	const appMenu = [
		{
			id: `${APP_ID}_file`,
			title: "File",
			accessKey: ak("f"),
			menuChildren: [
				{ ...aboutMenuItem, title: `About ${APP_NAME}` },
				{
					...closeWindowMenuItemHelper(`${APP_ID}_close_window`, () =>
						windowClose(WINDOW_ID, quitAppHelper(APP_ID, APP_NAME, appIcon)),
					),
					accessKey: ak("c"),
					keyboardShortcut: shortcut(`${APP_ID}_close_window`, "⌥W"),
				},
			],
		},
		// Edit menu — the Themes tab exposes a background-image URL text field.
		// Commands act on the focused field; ⌘Z/⌘X/⌘C/⌘V/⌘A work natively there.
		editMenu,
	];

	const themesTab = useThemesTab({
		packageIcon: activePackage.icon,
		packageName: activePackage.name,
		themesList,
		switchTheme,
		activeThemeId: appearanceState.activeTheme.id,
		// The layout drawn, which a stored choice the package lacks is not.
		scrollArrows: resolveClassicyScrollArrows(appearanceState, layout),
		scrollArrowLayouts: layout.scrollBar?.arrows ?? ONE_SCROLL_ARROW_LAYOUT,
		setScrollArrows,
		// Same on-when-unset default ClassicyWindow applies when reading it.
		doubleClickTitleToCollapse: doubleClickTitleToCollapse !== false,
		toggleDoubleClickTitleToCollapse,
		uiScale,
		setUiScale,
		saveTheme,
		loadThemeFile,
		copyThemeLink: themeLinkCopy?.copy,
		copiedThemeName: themeLinkCopy?.copiedThemeName ?? null,
		themeFileAccept: classicyThemeFileAccept(activePackage.themeFileImporter),
	});

	const packagesTab = usePackagesTab({
		packages,
		activePackageId: activePackage.id,
		changePackage,
	});

	const optionsTab = useOptionsTab({
		pkg: activePackage,
		theme: appearanceState.activeTheme,
		editingCustomTheme: isCustomThemeActive(appearanceState),
		changeMetric: changeKnob,
	});

	const desktopTab = useDesktopTab({
		bg,
		themePackage: appearanceState.activeTheme.package,
		bgPosition: appearanceState.activeTheme.desktop.backgroundPosition,
		bgRepeat: appearanceState.activeTheme.desktop.backgroundRepeat,
		bgSize: appearanceState.activeTheme.desktop.backgroundSize,
		changeBackground,
		setBackgroundURL,
		alignBackground,
		repeatBackground,
		backgroundSize,
	});

	// The active theme's own package, as the reducer validates its colors
	// (a theme of another package draws that package's, or none).
	const themePackage = packages.find(
		(pkg) =>
			pkg.id ===
			(appearanceState.activeTheme.package ??
				CLASSICY_DEFAULT_APPEARANCE_PACKAGE_ID),
	);
	const colorsTab = useColorsTab({
		theme: appearanceState.activeTheme,
		editingCustomTheme: isCustomThemeActive(appearanceState),
		changeColor,
		appId: APP_ID,
		colorFamilies: themePackage?.colorFamilies,
		// Its words for the core's colors (Windows 98's "3D Objects").
		colorLabels: themePackage?.colorLabels,
	});

	// The guide's body size, the theme's own else its package's default, for
	// the Fonts tab's Apple Guide row.
	const appleGuideBodySize = useMemo(() => {
		const theme = appearanceState.activeTheme;
		const size = (measurements: ClassicyThemeMeasurements) => {
			const value = measurements.appleGuide?.bodyFontSize;
			return typeof value === "number" ? value : undefined;
		};
		return (
			size(theme.measurements) ??
			size(classicyThemeMeasurementDefaults(theme.package))
		);
	}, [appearanceState.activeTheme]);

	const fontsTab = useFontsTab({
		typography,
		changeFont,
		changeFontSize,
		fontFamilies: activePackage.fontFamilies,
		changeFamilyFont,
		changeFamilyFontSize,
		appleGuideBodySize,
		// The face the guide draws in: the theme's, else its package's
		// default (a custom theme forked before Platinum named its face).
		appleGuideBody: classicyThemeAppleGuideBody(appearanceState.activeTheme),
	});

	const metricsTab = useMetricsTab({
		theme: appearanceState.activeTheme,
		packageId: activePackage.id,
		editingCustomTheme: isCustomThemeActive(appearanceState),
		changeMetric,
	});

	// The pack that plays: the theme's, else the default one the provider
	// falls back to. `registeredSoundPacks` is a dependency so a pack that
	// registers late (or the default an alert-less pack inherits from) shows.
	const activeSoundPack = playingClassicySoundPack(
		registeredSoundPacks,
		currentSoundPack,
	);
	// biome-ignore lint/correctness/useExhaustiveDependencies: `registeredSoundPacks` re-reads the default pack's alerts an alert-less pack inherits.
	const packAlerts = useMemo(
		() => [...classicyPackAlerts(activeSoundPack)],
		[activeSoundPack, registeredSoundPacks],
	);
	const soundTab = useSoundTab({
		soundPacks,
		soundPack: currentSoundPack,
		changeSoundPack,
		alerts: packAlerts,
		alertSound:
			(activeSoundPack
				? resolveClassicyAlertSound(activeSoundPack, appearanceState.alertSound)
				: appearanceState.alertSound) ?? "",
		changeAlertSound,
		alertVolume: appearanceState.alertVolume ?? 100,
		changeAlertVolume,
		previewAlertVolume,
	});

	// Reopened in the session, the panel shows the page it was left on (WIG
	// Ch.8 p.146; HIG7 p.146).
	const sessionTab = useClassicySessionTab(APP_ID, APPEARANCE_MANAGER_TABS_KEY);
	const tabs = useMemo(
		// Packages and Options follow Themes: the package is the outermost
		// choice, its knobs next. Colors sits between Desktop and Fonts: Mac OS
		// 8.5's Appearance panel puts its color tab ahead of Fonts. Metrics
		// follows Fonts, ahead of Sound.
		() => [
			themesTab,
			packagesTab,
			optionsTab,
			desktopTab,
			colorsTab,
			fontsTab,
			metricsTab,
			soundTab,
		],
		[
			themesTab,
			packagesTab,
			optionsTab,
			desktopTab,
			colorsTab,
			fontsTab,
			metricsTab,
			soundTab,
		],
	);

	return (
		<ClassicyApp
			id={APP_ID}
			// Its File menu ends with the automatic Quit, ⌥Q in every package
			// (the Keyboard control panel edits it under Windows 98).
			quitMenuItem={{ keyboardShortcut: "⌥Q" }}
			name={APP_NAME}
			icon={appIcon}
			defaultWindow={"AppearanceManager_1"}
			showDesktopIcon={false}
			showInApplicationsFolder={false}
			addSystemMenu={true}
		>
			<ClassicyWindow
				id={WINDOW_ID}
				title={identity.name}
				appId={APP_ID}
				closable={true}
				resizable={false}
				zoomable={false}
				scrollable={false}
				collapsable={false}
				// HIG (audit ch. 6 §35): control-panel windows respect the
				// 492×340 absolute ceiling. 480 stays under it (was 500).
				initialSize={[480, 0]}
				initialPosition={[300, 50]}
				modal={false}
				appMenu={appMenu}
			>
				<div className={"classicyAppearanceManagerContent"}>
					{/* Eight tabs need the compact strip, which scrolls sideways
					    when they overflow the 480 px panel. */}
					<ClassicyTabs tabs={tabs} size="small" {...sessionTab} />
					<ClassicyButton onClickFunc={quitApp}>Quit</ClassicyButton>
				</div>
			</ClassicyWindow>
			{aboutWindow}
			{themeFileError && (
				<ClassicyAlert
					id={THEME_FILE_ALERT_ID}
					appId={APP_ID}
					alertType={"stop"}
					label={themeFileError.label}
					message={themeFileError.message}
					onClose={() => setThemeFileError(null)}
				/>
			)}
		</ClassicyApp>
	);
};
