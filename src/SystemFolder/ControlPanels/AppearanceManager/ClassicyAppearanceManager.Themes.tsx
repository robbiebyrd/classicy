import { type ChangeEvent, useCallback, useMemo, useRef } from "react";
import {
	CLASSICY_SCROLL_ARROWS,
	type ClassicyScrollArrows,
} from "@/Appearance/ClassicyAppearanceDefaults";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import type { ClassicyAssetSource } from "@/Appearance/ClassicyAssetSource";
import { ClassicyButton } from "@/SystemFolder/SystemResources/Button/ClassicyButton";
import { ClassicyCheckbox } from "@/SystemFolder/SystemResources/Checkbox/ClassicyCheckbox";
import { ClassicyControlLabel } from "@/SystemFolder/SystemResources/ControlLabel/ClassicyControlLabel";
import { ClassicyPopUpMenu } from "@/SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenu";
import type { TabIndividual } from "@/SystemFolder/SystemResources/Tabs/ClassicyTabs";

/** The whole-interface scale factors the Appearance panel offers (#365). */
const CLASSICY_UI_SCALE_OPTIONS: { value: string; label: string }[] = [
	{ value: "1", label: "100%" },
	{ value: "1.1", label: "110%" },
	{ value: "1.2", label: "120%" },
	{ value: "1.5", label: "150%" },
];

/** What the scroll arrow menu calls each layout a package may draw. */
const SCROLL_ARROWS_LABELS: Record<ClassicyScrollArrows, string> = {
	single: "One at each end",
	together: "Both at one end (Smart Scrolling)",
	double: "Both at each end",
};

interface ThemesTabProps {
	/**
	 * The active Appearance Package's icon (`ClassicyAppearancePackage.icon`),
	 * shown in the label; a generic package glyph when it has none.
	 */
	packageIcon?: ClassicyAssetSource;
	/** The active Appearance Package's name, shown in the label. */
	packageName: string;
	themesList: { value: string; label: string }[] | undefined;
	switchTheme: (e: ChangeEvent<HTMLSelectElement>) => void;
	activeThemeId: string;
	/** The scroll arrow layout drawn (`resolveClassicyScrollArrows`). */
	scrollArrows: ClassicyScrollArrows;
	/**
	 * The arrow layouts the active package draws (its layout's
	 * `scrollBar.arrows`), in its order. The menu is shown for two or more.
	 */
	scrollArrowLayouts: readonly ClassicyScrollArrows[];
	setScrollArrows: (arrows: ClassicyScrollArrows) => void;
	doubleClickTitleToCollapse: boolean;
	toggleDoubleClickTitleToCollapse: (checked: boolean) => void;
	/** The whole-interface scale factor (#365); 1 is life size. */
	uiScale: number;
	setUiScale: (scale: number) => void;
	/** Saves the active theme (built-in or custom) as a theme file. */
	saveTheme: () => void;
	/** Loads the theme file the user picked. */
	loadThemeFile: (file: File) => void;
	/**
	 * Copies the active theme's link (`createClassicyThemeLink`) to the
	 * clipboard. Copy Theme Link is shown only when it is given, which the
	 * panel does while a desktop opens theme links (`themeLinks`).
	 */
	copyThemeLink?: () => void;
	/** The theme whose link is on the clipboard, named in a status line. */
	copiedThemeName?: string | null;
	/**
	 * The file picker's `accept` list: Classicy's JSON theme files, plus the
	 * active package's theme file importer's extensions
	 * (`classicyThemeFileAccept`). Default: JSON alone.
	 */
	themeFileAccept?: string;
}

export const useThemesTab = ({
	packageIcon,
	packageName,
	themesList,
	switchTheme,
	activeThemeId,
	scrollArrows,
	scrollArrowLayouts,
	setScrollArrows,
	doubleClickTitleToCollapse,
	toggleDoubleClickTitleToCollapse,
	uiScale,
	setUiScale,
	saveTheme,
	loadThemeFile,
	copyThemeLink,
	copiedThemeName = null,
	themeFileAccept = "application/json,.json",
}: ThemesTabProps): TabIndividual => {
	// A plain hidden file input, opened by the Load button: one file per pick
	// and nothing to show, so ClassicyFileInput's running file list would only
	// get in the way.
	const fileInputRef = useRef<HTMLInputElement>(null);
	// The generic package glyph: the core icon tree's extension icon, for a
	// package that brings no icon of its own.
	const genericPackageIcon = useClassicyAsset("icons", "system.extension");
	const openFilePicker = useCallback(() => fileInputRef.current?.click(), []);
	const onFilePicked = useCallback(
		(e: ChangeEvent<HTMLInputElement>) => {
			const file = e.currentTarget.files?.[0];
			// Clear the input so picking the same file again still fires change.
			e.currentTarget.value = "";
			if (file) loadThemeFile(file);
		},
		[loadThemeFile],
	);

	return useMemo(
		() => ({
			title: "Themes",
			children: (
				<>
					<ClassicyControlLabel
						label={`The current Appearance Package is ${packageName}`}
						icon={packageIcon ?? genericPackageIcon}
					/>
					<br />
					{themesList && (
						<ClassicyPopUpMenu
							id={"select_theme"}
							label={"Selected Theme"}
							labelPosition="left"
							options={themesList}
							onChangeFunc={switchTheme}
							selected={activeThemeId || "default"}
						/>
					)}
					<div className={"classicyAppearanceManagerThemeFileRow"}>
						<ClassicyButton onClickFunc={saveTheme}>Save Theme…</ClassicyButton>
						<ClassicyButton onClickFunc={openFilePicker}>
							Load Theme…
						</ClassicyButton>
						{copyThemeLink && (
							<ClassicyButton onClickFunc={copyThemeLink}>
								Copy Theme Link
							</ClassicyButton>
						)}
						<input
							ref={fileInputRef}
							type="file"
							accept={themeFileAccept}
							hidden
							data-testid="appearance_theme_file_input"
							onChange={onFilePicked}
						/>
					</div>
					{copyThemeLink && (
						<div
							role="status"
							className={"classicyAppearanceManagerThemeLinkStatus"}
						>
							{copiedThemeName && (
								<ClassicyControlLabel
									label={`The link to “${copiedThemeName}” is on the clipboard.`}
								/>
							)}
						</div>
					)}
					{/* The scroll arrow layouts the package draws; Mac OS 8's
					    Appearance "Options" tab offers its two as the Smart
					    Scrolling check box. */}
					{scrollArrowLayouts.length > 1 && (
						<ClassicyPopUpMenu
							id={"appearance_scroll_arrows"}
							label={"Scroll arrows:"}
							labelPosition="left"
							options={scrollArrowLayouts.map((value) => ({
								value,
								label: SCROLL_ARROWS_LABELS[value],
							}))}
							onChangeFunc={(e) => {
								const chosen = CLASSICY_SCROLL_ARROWS.find(
									(arrows) => arrows === e.currentTarget.value,
								);
								if (chosen) setScrollArrows(chosen);
							}}
							selected={scrollArrows}
						/>
					)}
					{/* Smart Scrolling's Options-tab neighbor: a title-bar
					    double-click collapses the window (WindowShade) when on. */}
					<ClassicyCheckbox
						id={"appearance_double_click_title_to_collapse"}
						label={"Double-click title bar to collapse windows"}
						checked={doubleClickTitleToCollapse}
						onClickFunc={toggleDoubleClickTitleToCollapse}
					/>
					{/* Scales the whole desktop up by a factor (#365). */}
					<ClassicyPopUpMenu
						id={"appearance_ui_scale"}
						label={"Interface scale"}
						labelPosition="left"
						options={CLASSICY_UI_SCALE_OPTIONS}
						onChangeFunc={(e) => setUiScale(Number(e.currentTarget.value))}
						selected={String(uiScale)}
					/>
				</>
			),
		}),
		[
			packageIcon,
			genericPackageIcon,
			packageName,
			themesList,
			switchTheme,
			activeThemeId,
			scrollArrows,
			scrollArrowLayouts,
			setScrollArrows,
			doubleClickTitleToCollapse,
			toggleDoubleClickTitleToCollapse,
			uiScale,
			setUiScale,
			saveTheme,
			openFilePicker,
			onFilePicked,
			copyThemeLink,
			copiedThemeName,
			themeFileAccept,
		],
	);
};
