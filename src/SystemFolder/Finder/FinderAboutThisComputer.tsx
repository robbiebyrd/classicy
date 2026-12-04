import { classicyLog } from "@/SystemFolder/SystemResources/Log/ClassicyLog";
import "./FinderAboutThisComputer.scss";
import type { CSSProperties, FC as FunctionalComponent } from "react";
import { useEffect, useState } from "react";
import { useClassicyAsset } from "@/Appearance/ClassicyAssetRegistry";
import { useAppManagerDispatch } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { describeAppAction } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManifest";
import { FINDER_ABOUT_THIS_COMPUTER_WINDOW_ID } from "@/SystemFolder/Finder/FinderContext";
import { ClassicyBalloonHelp } from "@/SystemFolder/SystemResources/BalloonHelp/ClassicyBalloonHelp";
import { ClassicyIconImage } from "@/SystemFolder/SystemResources/Icon/ClassicyIconImage.internal";
import { ClassicyProgressBar } from "@/SystemFolder/SystemResources/ProgressBar/ClassicyProgressBar";
import { ClassicyScrollArea } from "@/SystemFolder/SystemResources/ScrollArea/ClassicyScrollArea";
import { ClassicyWindow } from "@/SystemFolder/SystemResources/Window/ClassicyWindow";
import packageJson from "../../../package.json";

const BUILT_IN_MEMORY_MB = 64;
const OS_USED_MB_DEFAULT = 20.5;
const VIRTUAL_MEMORY = "Off";

interface MemoryMeasurement {
	bytes: number;
}

const appId = "Finder.app";

const { version } = packageJson;
const pkgExtra = packageJson as Record<string, unknown>;
const release =
	typeof pkgExtra.release === "string" ? pkgExtra.release : "Classicy";

type FinderAboutThisComputerProps = {
	/** Extra class names, forwarded to the `ClassicyWindow` root. */
	className?: string;
	/** Inline style, forwarded to the `ClassicyWindow` root. */
	style?: CSSProperties;
};

export const FinderAboutThisComputer: FunctionalComponent<
	FinderAboutThisComputerProps
> = ({ className, style }) => {
	const classicyBg = useClassicyAsset("icons", "classicy.bg") ?? "";
	const classicyLogo = useClassicyAsset("systemArt", "aboutLogo") ?? "";
	const macosIcon = useClassicyAsset("icons", "system.macos") ?? "";
	const macIcon = useClassicyAsset("icons", "system.mac") ?? "";
	const dispatch = useAppManagerDispatch();
	const [osUsedMb, setOsUsedMb] = useState<number>(OS_USED_MB_DEFAULT);

	useEffect(() => {
		const perf = performance as Performance & {
			measureUserAgentSpecificMemory?: () => Promise<MemoryMeasurement>;
		};
		if (typeof perf.measureUserAgentSpecificMemory === "function") {
			perf
				.measureUserAgentSpecificMemory()
				.then((result) => setOsUsedMb(result.bytes / (1024 * 1024)))
				.catch(() => {
					classicyLog(
						"info",
						"Finder",
						"Could not measure memory usage, using default value",
					);
					// API unavailable (e.g. missing cross-origin isolation) — keep default
				});
		} else {
			classicyLog(
				"info",
				"Finder",
				"Memory measurement API not available, using default value",
			);
		}
	}, []);

	const largestUnusedMb = BUILT_IN_MEMORY_MB - osUsedMb;

	// Balloon content comes from the Finder manifest — live metadata, not a
	// hardcoded string — proving the registerApp commentary round-trip.
	const aboutBalloon = describeAppAction(
		"Finder.app",
		"ClassicyAppFinderAboutThisComputerOpen",
	);

	const versionLabel = release
		? `Classicy ${version} (${release})`
		: `Classicy ${version}`;

	return (
		<ClassicyWindow
			id={FINDER_ABOUT_THIS_COMPUTER_WINDOW_ID}
			appId={appId}
			className={className}
			style={style}
			hideIcon={true}
			title="About This Computer"
			closable={true}
			resizable={false}
			zoomable={false}
			// Scrolls only on a desktop too small for it, where the window's
			// size caps draw it smaller than its size: its contents keep the
			// layout they have at its size and stay reachable by the window's
			// scroll bars. At its size it is drawn as a window that does not
			// scroll.
			scrollable="whenCapped"
			collapsable={false}
			taskbarButton={false}
			initialSize={[520, 290]}
			initialPosition={["center", "center"]}
			onCloseFunc={() =>
				dispatch({ type: "ClassicyAppFinderAboutThisComputerClose" })
			}
		>
			<div className="finderAboutThisComputer">
				<div className="finderAboutThisComputerHeader">
					<div
						className="finderAboutThisComputerBanner"
						style={{
							backgroundSize: "cover",
							backgroundPosition: "bottom left",
							backgroundImage: `url("${classicyBg}")`,
							backgroundRepeat: "no-repeat",
						}}
					>
						<img src={classicyLogo} alt="Classicy" />
						{/* <p>{release ?? "Classicy"}</p> */}
					</div>
					<div className="finderAboutThisComputerVersion">
						<img src={macosIcon} alt="Classicy" />
						{aboutBalloon ? (
							<ClassicyBalloonHelp
								title={aboutBalloon.title}
								content={aboutBalloon.content}
							>
								<span>{versionLabel}</span>
							</ClassicyBalloonHelp>
						) : (
							<span>{versionLabel}</span>
						)}
					</div>
				</div>
				<div className="finderAboutThisComputerInfo">
					<div className="finderAboutThisComputerMemoryStats">
						<p>
							<strong>Built-in Memory:</strong> {BUILT_IN_MEMORY_MB} MB
						</p>
						<p>
							<strong>Virtual Memory:</strong> {VIRTUAL_MEMORY}
						</p>
						<p>
							<strong>Largest Unused Block:</strong>{" "}
							{largestUnusedMb.toFixed(1)} MB
						</p>
					</div>
					<p className="finderAboutThisComputerCopyright">
						Not &trade; &amp; &copy; Apple Computer, Inc. 1983&ndash;1999
					</p>
				</div>
				<ClassicyScrollArea className="finderAboutThisComputerUsage">
					<div className="finderAboutThisComputerUsageItem">
						<ClassicyIconImage src={macIcon} alt="Classicy" />
						<span className="finderAboutThisComputerUsageName">Classicy</span>
						<span className="finderAboutThisComputerUsageSize">
							{osUsedMb.toFixed(1)} MB
						</span>
						<div className="finderAboutThisComputerUsageBar">
							<ClassicyProgressBar value={osUsedMb} max={BUILT_IN_MEMORY_MB} />
						</div>
					</div>
				</ClassicyScrollArea>
			</div>
		</ClassicyWindow>
	);
};
