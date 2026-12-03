import "./ClassicyStartupScreen.scss";
import classNames from "classnames";
import {
	type CSSProperties,
	type FC as FunctionalComponent,
	useEffect,
	useMemo,
	useState,
} from "react";
import {
	classicyAppIdentityFrom,
	useClassicyAppIdentityOverrides,
} from "@/Appearance/ClassicyAppIdentity";
import {
	useClassicyAsset,
	useClassicyOwnAsset,
} from "@/Appearance/ClassicyAssetRegistry";
import { useAppManager } from "@/SystemFolder/ControlPanels/AppManager/ClassicyAppManagerUtils";
import { useSoundDispatch } from "@/SystemFolder/ControlPanels/SoundManager/ClassicySoundManagerContext";
import { useClassicyBootScreenActive } from "@/SystemFolder/SystemResources/Boot/ClassicyBootScreenActive";
import {
	hasShownStartupScreenThisSession,
	markStartupScreenShownThisSession,
} from "@/SystemFolder/SystemResources/Boot/ClassicyStartupScreenSession";
import { ClassicyIconImage } from "@/SystemFolder/SystemResources/Icon/ClassicyIconImage.internal";
import { ClassicyProgressBar } from "@/SystemFolder/SystemResources/ProgressBar/ClassicyProgressBar";

interface ClassicyStartupScreenProps {
	/**
	 * How long the splash stays up, in milliseconds; the progress bar fills and
	 * the extension parade completes over this span. Defaults to `4000`.
	 */
	duration?: number;
	/**
	 * Overrides the logo image shown beside the wordmark (`wordmark` is its alt
	 * text). Defaults to the registered `startupLogo` system art.
	 */
	logo?: string;
	/** Overrides the wordmark text shown next to the logo. Defaults to `"Classicy"`. */
	wordmark?: string;
	/** Extra class names, merged onto the root element after the component's own. */
	className?: string;
	/** Inline style, merged onto the root element after the component's own. */
	style?: CSSProperties;
}

/**
 * The Classicy boot splash: covers the already-mounted desktop, plays the boot
 * chime (`ClassicyBoot`), fills a "Starting Up…" progress bar over `duration`
 * ms, then removes itself.
 *
 * Along the bottom, an extension parade reveals one icon at a time: icons
 * added with `ClassicyBootParadeIconAdd` (e.g. by `ClassicyApp`'s `bootIcon`)
 * first, then every `extension` app but one its `bootIcon={false}` keeps out,
 * each in registration order — the last
 * lands before the bar completes.
 *
 * An Appearance Package that registers its own `bootScreen` system art (an
 * image; Windows 98's animated boot screen, Windows 95's under its theme's
 * asset variant) is drawn instead, alone, over the whole screen
 * (`classicyStartupScreenImage`): no panel, progress bar or parade, the boot
 * sound and `duration` kept. Only the active package's own registration
 * counts, so Platinum and System 7, which register none, draw the panel.
 *
 * Shows once per browser-tab session (sessionStorage); call
 * `resetStartupScreenSession()` to show it again in tests or demos. You rarely
 * mount it yourself: `ClassicyDesktop` does (through `ClassicyBootSequence`),
 * configured by its `startupScreen`, `startupDuration`, `startupLogo` and
 * `startupWordmark` props; its `bootScreen` prop replaces this component.
 * Deliberately self-contained — it does not touch the window manager, app
 * registration, or focus system.
 */
export const ClassicyStartupScreen: FunctionalComponent<
	ClassicyStartupScreenProps
> = ({ duration = 4000, logo, wordmark = "Classicy", className, style }) => {
	const defaultLogo = useClassicyAsset("systemArt", "startupLogo") ?? "";
	const bootImage = useClassicyOwnAsset("systemArt", "bootScreen");
	const [visible, setVisible] = useState(
		() => !hasShownStartupScreenThisSession(),
	);
	const [progress, setProgress] = useState(0);
	const player = useSoundDispatch();
	// Covering the desktop: what waits for the boot (a theme link's alerts,
	// notifications) waits while it shows.
	useClassicyBootScreenActive(visible);

	// Both parade sources register during mount, before the splash covers the
	// desktop: extension apps dispatch ClassicyAppLoad and hosts/apps dispatch
	// ClassicyBootParadeIconAdd. The store is the parade's source of truth.
	// Select stable references and derive with useMemo — a filtering selector
	// would return a fresh array every snapshot.
	const apps = useAppManager((state) => state.System.Manager.Applications.apps);
	const paradeIcons = useAppManager(
		(state) => state.System.Manager.Boot.paradeIcons,
	);
	// The active package's `apps` overrides, resolved here at render: the
	// store keeps each entry's own name and icon.
	const overrides = useClassicyAppIdentityOverrides();
	// Injected parade icons lead, then extension apps — both in registration
	// order. Keys are prefixed so a manual icon id can never collide with an
	// app id. An injected entry is named by its id's display name; it takes
	// the package's icon only when it shows its app's own (`followsAppIcon`).
	const paradeEntries = useMemo(
		() => [
			...paradeIcons.map((entry) => {
				const identity = classicyAppIdentityFrom(overrides, entry.id, {
					name: entry.name ?? "",
					icon: entry.icon,
				});
				return {
					key: `parade:${entry.id}`,
					icon: entry.followsAppIcon ? identity.icon : entry.icon,
					name: identity.name,
				};
			}),
			...Object.values(apps)
				// An extension kept out (`bootIcon={false}`) shows none.
				.filter((app) => app.extension && app.noBootParade !== true)
				.map((app) => {
					const identity = classicyAppIdentityFrom(overrides, app.id, app);
					return {
						key: `ext:${app.id}`,
						icon: identity.icon,
						name: identity.name,
					};
				}),
		],
		[paradeIcons, apps, overrides],
	);

	// Mac OS 7-style parade: with N icons, icon i appears once elapsed time
	// passes (i + 1) × duration / (N + 1) — the last icon lands before the
	// progress bar completes.
	const revealInterval = duration / (paradeEntries.length + 1);
	const elapsed = (progress / 100) * duration;
	const visibleParadeEntries = paradeEntries.slice(
		0,
		Math.min(paradeEntries.length, Math.floor(elapsed / revealInterval)),
	);

	useEffect(() => {
		if (!visible) return;
		markStartupScreenShownThisSession();
		player({ type: "ClassicySoundPlay", sound: "ClassicyBoot" });
	}, [visible, player]);

	useEffect(() => {
		if (!visible) return;
		const startedAt = Date.now();
		const tick = setInterval(() => {
			const elapsed = Date.now() - startedAt;
			if (elapsed >= duration) {
				setVisible(false);
			} else {
				setProgress((elapsed / duration) * 100);
			}
		}, 50);
		return () => clearInterval(tick);
	}, [visible, duration]);

	if (!visible) return null;

	if (bootImage) {
		return (
			<div
				className={classNames(
					"classicyStartupScreen",
					"classicyStartupScreenImage",
					className,
				)}
				style={style}
				role="status"
				aria-label="Starting Up…"
			>
				<img src={bootImage} alt="" draggable={false} />
			</div>
		);
	}

	return (
		<div
			className={classNames("classicyStartupScreen", className)}
			style={style}
			role="status"
		>
			<div className="classicyStartupScreenPanel">
				<div className="classicyStartupScreenLogo">
					<img src={logo ?? defaultLogo} alt={wordmark} />
					<span className="classicyStartupScreenWordmark">{wordmark}</span>
				</div>
				<div className="classicyStartupScreenProgress">
					<ClassicyProgressBar
						value={progress}
						max={100}
						label="Starting Up…"
						labelPosition="above"
						labelAlign="center"
					/>
				</div>
			</div>
			{visibleParadeEntries.length > 0 && (
				<div className="classicyStartupScreenExtensions">
					{visibleParadeEntries.map((entry) => (
						<ClassicyIconImage
							key={entry.key}
							src={entry.icon}
							drawnAt={Number.POSITIVE_INFINITY}
							alt={entry.name}
							title={entry.name}
						/>
					))}
				</div>
			)}
		</div>
	);
};
