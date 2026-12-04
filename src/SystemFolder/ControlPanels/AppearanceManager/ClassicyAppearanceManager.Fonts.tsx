import { useCallback, useMemo } from "react";
import type { ClassicyAppearanceFontFamilies } from "@/Appearance/ClassicyAppearancePackage";
import { useActiveClassicyAppearancePackage } from "@/Appearance/ClassicyAppearancePackage";
import { useClassicyAssetTree } from "@/Appearance/ClassicyAssetRegistry";
import {
	type ClassicyThemeTypography,
	classicyThemeAppleGuideBody,
} from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyAppearance";
import { CLASSICY_FONT_SMOOTHING_DEFAULT_SIZE } from "@/SystemFolder/ControlPanels/AppearanceManager/ClassicyFontSmoothing";
import { useAppManagerDispatch } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { ClassicyCheckbox } from "@/SystemFolder/SystemResources/Checkbox/ClassicyCheckbox";
import { ClassicyControlLabel } from "@/SystemFolder/SystemResources/ControlLabel/ClassicyControlLabel";
import { ClassicyPopUpMenu } from "@/SystemFolder/SystemResources/PopUpMenu/ClassicyPopUpMenu";
import { ClassicySpinner } from "@/SystemFolder/SystemResources/Spinner/ClassicySpinner";
import type { TabIndividual } from "@/SystemFolder/SystemResources/Tabs/ClassicyTabs";
import { primaryFontFamily } from "./ClassicyFontStack";
import { listClassicyThemeFontFamilies } from "./ClassicyThemeFontFamilies";
import {
	CLASSICY_THEME_FONT_SIZE_MAX,
	CLASSICY_THEME_FONT_SIZE_MIN,
	type ClassicyThemeFontSizeKey,
	clampClassicyThemeFontSize,
} from "./ClassicyThemeFontSizes";
import { classicyThemeMeasurementDefaults } from "./ClassicyThemeMetrics";

/** Display labels for families whose CSS name is not what the tab shows. */
const CLASSICY_FONT_LABELS: Record<string, string> = {
	"VCR OSD Mono": "Digital",
};

/**
 * A family named for a pixel size (`"Charcoal 12"`) is a one-pixel strike
 * the chrome draws its text in while fonts are not smoothed
 * (`ClassicyFontSmoothing.ts`), not a family to pick.
 */
const isPixelStrike = (family: string) => /\s\d+$/.test(family);

interface FontsTabProps {
	typography: ClassicyThemeTypography;
	/**
	 * Called with the typography key (`ui`, `body`, `header`, `mono`,
	 * `digital`) and the bare family name the user picked.
	 */
	changeFont: (fontType: string, font: string) => void;
	changeFontSize: (fontType: string, size: number) => void;
	/**
	 * The active package's labels for its own fonts (`fontFamilies`): a row
	 * for each `typography.families` entry of the theme, in this order.
	 */
	fontFamilies?: Readonly<ClassicyAppearanceFontFamilies>;
	/** Called with a package font's name and the bare family name picked. */
	changeFamilyFont?: (name: string, font: string) => void;
	/** Called with a package font's name and the size typed. */
	changeFamilyFontSize?: (name: string, size: number) => void;
	/**
	 * The package the theme belongs to (`theme.package`), whose defaults
	 * fill `appleGuideBody` and `appleGuideBodySize` when they are not
	 * given. Absent, the active package's.
	 */
	packageId?: string;
	/**
	 * The theme's Apple Guide body size (`appleGuide.bodyFontSize`): the
	 * Apple Guide row also offers the pixel strikes drawn at it (Platinum's
	 * Classicy Schoolbook 12). Absent, the package's default
	 * (`classicyThemeMeasurementDefaults(packageId)`), so pass the theme's
	 * own when it has one.
	 */
	appleGuideBodySize?: number;
	/**
	 * The family Apple Guide sets the theme's body text in. Absent,
	 * `classicyThemeAppleGuideBody` resolves it: the theme's
	 * `typography.appleGuideBody`, else its package's default, so a theme
	 * saved before its package named one, a custom theme forked earlier,
	 * shows the face it draws. The Apple Guide Font row shows while there is
	 * one.
	 */
	appleGuideBody?: string;
}

export const useFontsTab = ({
	typography,
	changeFont,
	changeFontSize,
	fontFamilies,
	changeFamilyFont,
	changeFamilyFontSize,
	packageId: packageIdProp,
	appleGuideBodySize: appleGuideBodySizeProp,
	appleGuideBody: appleGuideBodyProp,
}: FontsTabProps): TabIndividual => {
	const fonts = useClassicyAssetTree("fonts");
	const activePackage = useActiveClassicyAppearancePackage();
	const packageId = packageIdProp ?? activePackage.id;
	// The Apple Guide row's face and size, resolved as the Manager resolves
	// them when a host passes only the typography: the theme's family, else
	// its package's default face, and its package's default body size.
	const appleGuideBody =
		appleGuideBodyProp ??
		classicyThemeAppleGuideBody({ package: packageId, typography });
	const appleGuideBodySize = useMemo(() => {
		if (appleGuideBodySizeProp !== undefined) return appleGuideBodySizeProp;
		const value =
			classicyThemeMeasurementDefaults(packageId).appleGuide?.bodyFontSize;
		return typeof value === "number" ? value : undefined;
	}, [appleGuideBodySizeProp, packageId]);
	// The spinner reports a typed size only once it is in its bounds (or
	// committed, clamped to them), never the keystrokes on the way, so a size
	// can be typed without the desktop redrawing at each one; it is clamped
	// here as well, the same bounds, so what is dispatched is what the field
	// shows (text that is not a number reports nothing).
	const reportSize = useCallback(
		(fontType: ClassicyThemeFontSizeKey, typed: string) => {
			const size = clampClassicyThemeFontSize(Number(typed));
			if (size !== undefined) changeFontSize(fontType, size);
		},
		[changeFontSize],
	);
	const reportFamilySize = useCallback(
		(name: string, typed: string) => {
			const size = clampClassicyThemeFontSize(Number(typed));
			if (size !== undefined) changeFamilyFontSize?.(name, size);
		},
		[changeFamilyFontSize],
	);
	const packageFonts = useMemo(
		() => listClassicyThemeFontFamilies(typography, fontFamilies),
		[typography, fontFamilies],
	);
	const fontOptions = useMemo(
		() =>
			Object.keys(fonts)
				.filter((family) => !isPixelStrike(family))
				.map((family) => ({
					label: CLASSICY_FONT_LABELS[family] ?? family,
					value: family,
				})),
		[fonts],
	);
	// Apple Guide's body family may be a strike made for the guide's own
	// body size: its menu offers the strikes at that size too.
	const guideFontOptions = useMemo(
		() => [
			...fontOptions,
			...Object.keys(fonts)
				.filter(
					(family) =>
						isPixelStrike(family) &&
						appleGuideBodySize !== undefined &&
						family.endsWith(` ${appleGuideBodySize}`),
				)
				.map((family) => ({
					label: CLASSICY_FONT_LABELS[family] ?? family,
					value: family,
				})),
		],
		[fonts, fontOptions, appleGuideBodySize],
	);
	// Mac OS 8.5's "Smooth all fonts on screen" and its size, as its Fonts
	// tab lays them out (the size dimmed while the box is clear), offered
	// only while the drawing package's chrome text follows it (Platinum, not
	// System 7, whose 7.5 had no such option).
	const offersSmoothing = activePackage.fontSmoothing === true;
	const dispatch = useAppManagerDispatch();
	const smoothFonts = typography.smoothFonts === true;
	const smoothFontsSize =
		typography.smoothFontsSize ?? CLASSICY_FONT_SMOOTHING_DEFAULT_SIZE;
	const changeSmoothing = useCallback(
		(change: { smoothFonts?: boolean; smoothFontsSize?: number }) =>
			dispatch({ type: "ClassicyDesktopChangeFontSmoothing", ...change }),
		[dispatch],
	);
	return useMemo(
		() => ({
			title: "Fonts",
			children: (
				<div className={"classicyAppearanceManagerFontsColumn"}>
					{/* The font rows share three columns (label, pop-up, size) and one
					    row height, so a row without a size field (Small UI Font, Apple
					    Guide Font, a package font without a size) lines its pop-up up
					    with the others'. */}
					<div className={"classicyAppearanceManagerFontsGrid"}>
						<div className={"classicyAppearanceManagerFontsRow"}>
							<div className={"classicyAppearanceManagerFontsLabel"}>
								<ClassicyControlLabel
									label={"System Font"}
									direction={"left"}
								/>
							</div>
							<ClassicyPopUpMenu
								id={"ui"}
								options={fontOptions}
								selected={primaryFontFamily(typography.ui)}
								placeholder={"Custom"}
								onChangeFunc={(e) => changeFont("ui", e.target.value)}
							/>
							<ClassicySpinner
								id={"uiSize"}
								prefillValue={typography.uiSize}
								minValue={CLASSICY_THEME_FONT_SIZE_MIN}
								maxValue={CLASSICY_THEME_FONT_SIZE_MAX}
								onChangeFunc={(e) => reportSize("uiSize", e.target.value)}
							/>
						</div>
						<div className={"classicyAppearanceManagerFontsRow"}>
							<div className={"classicyAppearanceManagerFontsLabel"}>
								<ClassicyControlLabel
									label={"Small System Font"}
									direction={"left"}
								/>
							</div>
							<ClassicyPopUpMenu
								id={"body"}
								options={fontOptions}
								selected={primaryFontFamily(typography.body)}
								placeholder={"Custom"}
								onChangeFunc={(e) => changeFont("body", e.target.value)}
							/>
							<ClassicySpinner
								id={"bodySize"}
								prefillValue={typography.bodySize}
								minValue={CLASSICY_THEME_FONT_SIZE_MIN}
								maxValue={CLASSICY_THEME_FONT_SIZE_MAX}
								onChangeFunc={(e) => reportSize("bodySize", e.target.value)}
							/>
						</div>
						<div className={"classicyAppearanceManagerFontsRow"}>
							<div className={"classicyAppearanceManagerFontsLabel"}>
								<ClassicyControlLabel
									label={"Header Font"}
									direction={"left"}
								/>
							</div>
							<ClassicyPopUpMenu
								id={"header"}
								options={fontOptions}
								selected={primaryFontFamily(typography.header)}
								placeholder={"Custom"}
								onChangeFunc={(e) => changeFont("header", e.target.value)}
							/>
							<ClassicySpinner
								id={"headerSize"}
								prefillValue={typography.headerSize}
								minValue={CLASSICY_THEME_FONT_SIZE_MIN}
								maxValue={CLASSICY_THEME_FONT_SIZE_MAX}
								onChangeFunc={(e) => reportSize("headerSize", e.target.value)}
							/>
						</div>
						<div className={"classicyAppearanceManagerFontsRow"}>
							<div className={"classicyAppearanceManagerFontsLabel"}>
								<ClassicyControlLabel
									label={"Monospaced Font"}
									direction={"left"}
								/>
							</div>
							<ClassicyPopUpMenu
								id={"mono"}
								options={fontOptions}
								selected={primaryFontFamily(typography.mono)}
								placeholder={"Custom"}
								onChangeFunc={(e) => changeFont("mono", e.target.value)}
							/>
							<ClassicySpinner
								id={"monoSize"}
								prefillValue={typography.monoSize}
								minValue={CLASSICY_THEME_FONT_SIZE_MIN}
								maxValue={CLASSICY_THEME_FONT_SIZE_MAX}
								onChangeFunc={(e) => reportSize("monoSize", e.target.value)}
							/>
						</div>
						<div className={"classicyAppearanceManagerFontsRow"}>
							<div className={"classicyAppearanceManagerFontsLabel"}>
								<ClassicyControlLabel
									label={"Digital Font"}
									direction={"left"}
								/>
							</div>
							<ClassicyPopUpMenu
								id={"digital"}
								options={fontOptions}
								selected={primaryFontFamily(typography.digital)}
								placeholder={"Custom"}
								onChangeFunc={(e) => changeFont("digital", e.target.value)}
							/>
							<ClassicySpinner
								id={"digitalSize"}
								prefillValue={typography.digitalSize}
								minValue={CLASSICY_THEME_FONT_SIZE_MIN}
								maxValue={CLASSICY_THEME_FONT_SIZE_MAX}
								onChangeFunc={(e) => reportSize("digitalSize", e.target.value)}
							/>
						</div>
						{/* The small UI text's family, for a theme that names one
						    (`typography.uiSmall`, System 7's Geneva): its size is the
						    theme's `uiText` knobs' (`--ui-font-size-small`), not edited
						    here. */}
						{typography.uiSmall !== undefined && (
							<div className={"classicyAppearanceManagerFontsRow"}>
								<div className={"classicyAppearanceManagerFontsLabel"}>
									<ClassicyControlLabel
										label={"Small UI Font"}
										direction={"left"}
									/>
								</div>
								<ClassicyPopUpMenu
									id={"uiSmall"}
									options={fontOptions}
									selected={primaryFontFamily(typography.uiSmall)}
									placeholder={"Custom"}
									onChangeFunc={(e) => changeFont("uiSmall", e.target.value)}
								/>
							</div>
						)}
						{/* Apple Guide's body text family, shown while
						    `classicyThemeAppleGuideBody` resolves to one: the
						    theme's `typography.appleGuideBody`, else its own
						    registered package's default (Platinum's Classicy
						    Schoolbook 12); neither, the guide reads the body family
						    and the row is hidden. Its size is the theme's
						    `appleGuide` knobs' (`--apple-guide-body-font-size`), not
						    edited here. */}
						{appleGuideBody !== undefined && (
							<div className={"classicyAppearanceManagerFontsRow"}>
								<div className={"classicyAppearanceManagerFontsLabel"}>
									<ClassicyControlLabel
										label={"Apple Guide Font"}
										direction={"left"}
									/>
								</div>
								<ClassicyPopUpMenu
									id={"appleGuideBody"}
									options={guideFontOptions}
									selected={primaryFontFamily(appleGuideBody)}
									placeholder={"Custom"}
									onChangeFunc={(e) =>
										changeFont("appleGuideBody", e.target.value)
									}
								/>
							</div>
						)}
						{/* The active package's own fonts (`typography.families`):
						    Windows 98's caption, menu, message box and icon fonts.
						    An entry without a size (the icon font's is the Desktop
						    tab's label size) shows the family alone. */}
						{packageFonts.map(({ name, label, family }) => (
							<div key={name} className={"classicyAppearanceManagerFontsRow"}>
								<div className={"classicyAppearanceManagerFontsLabel"}>
									<ClassicyControlLabel label={label} direction={"left"} />
								</div>
								<ClassicyPopUpMenu
									id={`family-${name}`}
									options={fontOptions}
									selected={primaryFontFamily(family.font)}
									placeholder={"Custom"}
									onChangeFunc={(e) => changeFamilyFont?.(name, e.target.value)}
								/>
								{family.size !== undefined && (
									<ClassicySpinner
										id={`family-${name}-size`}
										prefillValue={family.size}
										minValue={CLASSICY_THEME_FONT_SIZE_MIN}
										maxValue={CLASSICY_THEME_FONT_SIZE_MAX}
										onChangeFunc={(e) => reportFamilySize(name, e.target.value)}
									/>
								)}
							</div>
						))}
					</div>
					{offersSmoothing && (
						<div className={"classicyAppearanceManagerFontsSmoothing"}>
							<ClassicyCheckbox
								id={"smoothFonts"}
								label={"Smooth all fonts on screen"}
								checked={smoothFonts}
								onClickFunc={(checked) =>
									changeSmoothing({ smoothFonts: checked })
								}
							/>
							<div className={"classicyAppearanceManagerFontsRow"}>
								<ClassicyControlLabel
									label={
										"turns on anti-aliasing for fonts equal and greater than:"
									}
									labelSize={"small"}
									direction={"left"}
								/>
								<ClassicySpinner
									id={"smoothFontsSize"}
									labelTitle={"Size:"}
									prefillValue={smoothFontsSize}
									minValue={CLASSICY_THEME_FONT_SIZE_MIN}
									maxValue={CLASSICY_THEME_FONT_SIZE_MAX}
									disabled={!smoothFonts}
									onChangeFunc={(e) => {
										const size = clampClassicyThemeFontSize(
											Number(e.target.value),
										);
										if (size !== undefined)
											changeSmoothing({ smoothFontsSize: size });
									}}
								/>
							</div>
						</div>
					)}
				</div>
			),
		}),
		[
			typography,
			changeFont,
			reportSize,
			fontOptions,
			guideFontOptions,
			appleGuideBody,
			smoothFonts,
			offersSmoothing,
			smoothFontsSize,
			changeSmoothing,
			packageFonts,
			changeFamilyFont,
			reportFamilySize,
		],
	);
};
