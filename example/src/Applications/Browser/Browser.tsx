import {
	ClassicyApp,
	ClassicyBevelButton,
	ClassicyButton,
	ClassicyCheckbox,
	ClassicyControlGroup,
	ClassicyControlLabel,
	ClassicyIcons,
	ClassicyInput,
	ClassicyWindow,
	quitAppHelper,
	resolveClassicyAsset,
	useAppManager,
	useAppManagerDispatch,
	useClassicyAsset,
} from "@classicy/classicy";
import DOMPurify from "dompurify";
import {
	type FC as FunctionalComponent,
	type KeyboardEvent,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";

import "./Browser.scss";
import "./BrowserContext";
import {
	type BrowserData,
	type BrowserFavorite,
	isBrowserData,
} from "./BrowserContext";
import {
	DEFAULT_PROXY_CONFIG,
	type TimeMachineProxyConfig,
	useBrowserNavigation,
} from "./useBrowserNavigation";

// Read at call time, not captured at import, so a later icon registration
// reaches the seeded favorites.
const defaultFavorites = (): BrowserFavorite[] => [
	{
		id: "cnn",
		title: "CNN",
		url: "http://www.cnn.com/",
		icon:
			resolveClassicyAsset("icons", "applications.internetExplorer.news") ?? "",
	},
];

interface ShadowLinkClick {
	href: string;
	rawHref: string;
}

const ShadowContent: FunctionalComponent<{
	html: string;
	onLinkClick: (link: ShadowLinkClick) => void;
}> = ({ html, onLinkClick }) => {
	const hostRef = useRef<HTMLDivElement>(null);
	const shadowRef = useRef<ShadowRoot | null>(null);
	const onLinkClickRef = useRef(onLinkClick);
	onLinkClickRef.current = onLinkClick;

	useEffect(() => {
		if (hostRef.current && !shadowRef.current) {
			shadowRef.current = hostRef.current.attachShadow({ mode: "open" });
		}
		// No cleanup: ShadowRoot cannot be detached once attached (browser limitation)
	}, []);

	useEffect(() => {
		if (shadowRef.current) {
			// Content is sanitized via DOMPurify before being set
			shadowRef.current.innerHTML = DOMPurify.sanitize(html, {
				FORCE_BODY: true,
			});
		}
	}, [html]);

	useEffect(() => {
		const shadow = shadowRef.current;
		if (!shadow) return;
		const handler = (e: Event) => {
			const mouseEvent = e as MouseEvent;
			const clickTarget = mouseEvent.composedPath()[0] as
				| HTMLElement
				| undefined;
			if (!clickTarget) return;
			const anchor = clickTarget.closest?.("a");
			if (!anchor) return;
			mouseEvent.preventDefault();
			onLinkClickRef.current({
				href: anchor.href,
				rawHref: anchor.getAttribute("href") || "",
			});
		};
		shadow.addEventListener("click", handler);
		return () => shadow.removeEventListener("click", handler);
	}, []);

	return <div ref={hostRef} className="browserPage" />;
};

const PROTOCOL_OPTIONS = [
	{ value: "http:", label: "http" },
	{ value: "https:", label: "https" },
	{ value: "ws:", label: "ws" },
	{ value: "wss:", label: "wss" },
];

const DEFAULT_URL = "http://www.apple.com/";
const DEFAULT_HOME_LABEL = "Apple";
const DEFAULT_HOME_ICON_PATH = "applications.internetExplorer.apple";

export const Browser = () => {
	const appName = "Browser";
	const appId = "Browser.app";
	const appIcon =
		useClassicyAsset("icons", "applications.internetExplorer.app") ?? "";
	const defaultHomeIcon =
		useClassicyAsset("icons", DEFAULT_HOME_ICON_PATH) ?? "";

	const desktopEventDispatch = useAppManagerDispatch();
	const appState = useAppManager(
		(state) => state.System.Manager.Applications.apps[appId],
	);
	const rawData = appState?.data ?? {};
	const browserData: BrowserData = isBrowserData(rawData) ? rawData : {};

	const favorites: BrowserFavorite[] = browserData.favorites ?? [];

	const proxyConfig: TimeMachineProxyConfig =
		(browserData.proxyConfig as TimeMachineProxyConfig | undefined) ??
		DEFAULT_PROXY_CONFIG;

	const normalizeDomain = useCallback((url: string): string => {
		try {
			const hostname = new URL(url).hostname;
			return hostname.startsWith("www.") ? hostname.slice(4) : hostname;
		} catch {
			return "";
		}
	}, []);

	const homePage = browserData.homePage ?? {
		url: DEFAULT_URL,
		label: DEFAULT_HOME_LABEL,
		icon: defaultHomeIcon,
	};

	// Seed defaults once the app's state exists. Not keyed on the fields
	// themselves: clearing one later must not silently re-seed it.
	// biome-ignore lint/correctness/useExhaustiveDependencies: see above
	useEffect(() => {
		if (!appState) return;
		if (!browserData.favorites) {
			desktopEventDispatch({
				type: "ClassicyAppBrowserInitFavorites",
				favorites: defaultFavorites(),
			});
		}
		if (!browserData.homePage) {
			desktopEventDispatch({
				type: "ClassicyAppBrowserSetHomePage",
				url: DEFAULT_URL,
				label: DEFAULT_HOME_LABEL,
				icon: resolveClassicyAsset("icons", DEFAULT_HOME_ICON_PATH) ?? "",
			});
		}
	}, [appState, desktopEventDispatch]);

	const showFavoritesBar: boolean = browserData.showFavoritesBar ?? true;
	const [urlError, setUrlError] = useState(false);
	const [showSettings, setShowSettings] = useState(false);
	const refToolbar = useRef<HTMLDivElement>(null);
	const [isCompact, setIsCompact] = useState(false);

	// Settings form state — initialized from persisted config
	const [settingsForm, setSettingsForm] =
		useState<TimeMachineProxyConfig>(proxyConfig);

	// The protocol buttons are a radio group: the arrow keys choose the next
	// or previous protocol (wrapping) and move the focus to it, as the ARIA
	// radio group pattern has it.
	const onProtocolKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
		const step =
			e.key === "ArrowRight" || e.key === "ArrowDown"
				? 1
				: e.key === "ArrowLeft" || e.key === "ArrowUp"
					? -1
					: 0;
		if (step === 0 || !settingsForm.enabled) return;
		e.preventDefault();
		const current = PROTOCOL_OPTIONS.findIndex(
			(opt) => opt.value === settingsForm.protocol,
		);
		const next =
			(Math.max(current, 0) + step + PROTOCOL_OPTIONS.length) %
			PROTOCOL_OPTIONS.length;
		setSettingsForm((s) => ({ ...s, protocol: PROTOCOL_OPTIONS[next].value }));
		e.currentTarget
			.querySelectorAll<HTMLButtonElement>('[role="radio"]')
			[next]?.focus();
	};

	// Re-sync form when settings window opens
	const openSettings = useCallback(() => {
		setSettingsForm(proxyConfig);
		setShowSettings(true);
		desktopEventDispatch({
			type: "ClassicyWindowFocus",
			app: { id: appId },
			window: { id: "browser_settings" },
		});
	}, [proxyConfig, desktopEventDispatch]);

	const saveSettings = useCallback(() => {
		desktopEventDispatch({
			type: "ClassicyAppBrowserUpdateProxyConfig",
			proxyConfig: settingsForm,
		});
		setShowSettings(false);
	}, [settingsForm, desktopEventDispatch]);

	const showError = useCallback(() => {
		setUrlError(true);
		desktopEventDispatch({
			type: "ClassicyWindowFocus",
			app: { id: appId },
			window: { id: "browser_error" },
		});
	}, [desktopEventDispatch]);

	const recordVisit = useCallback(
		(url: string) => {
			desktopEventDispatch({
				type: "ClassicyAppBrowserRecordVisit",
				url,
			});
		},
		[desktopEventDispatch],
	);

	const {
		htmlContent,
		pageTitle,
		addressBarValue,
		setAddressBarValue,
		isLoading,
		statusText,
		canGoBack,
		canGoForward,
		goTo,
		goBack,
		goForward,
		handleContentClick,
	} = useBrowserNavigation({
		defaultUrl: DEFAULT_URL,
		proxyConfig,
		onShowError: showError,
		onRecordVisit: recordVisit,
	});

	const windowIcon = useMemo(() => {
		const currentDomain = normalizeDomain(addressBarValue);
		if (!currentDomain) return appIcon;
		if (normalizeDomain(homePage.url) === currentDomain) return homePage.icon;
		const match = favorites.find(
			(f) => normalizeDomain(f.url) === currentDomain,
		);
		return match ? match.icon : appIcon;
	}, [addressBarValue, homePage, favorites, normalizeDomain, appIcon]);

	// Hide button labels when toolbar is narrow
	useEffect(() => {
		if (!refToolbar.current) return;
		const observer = new ResizeObserver(([entry]) => {
			setIsCompact(entry.contentRect.width < 450);
		});
		observer.observe(refToolbar.current);
		return () => observer.disconnect();
	}, []);

	const quitApp = useCallback(() => {
		desktopEventDispatch(quitAppHelper(appId, appName, appIcon));
	}, [desktopEventDispatch, appIcon]);

	const appMenu = useMemo(
		() => [
			{
				id: "file",
				title: "File",
				menuChildren: [
					{
						id: `${appId}_settings`,
						title: "Settings…",
						onClickFunc: openSettings,
					},
					{
						id: `${appId}_quit`,
						title: "Quit",
						onClickFunc: quitApp,
					},
				],
			},
			{
				id: "view",
				title: "View",
				menuChildren: [
					{
						id: `${appId}_show_favorites`,
						title: "Show Favorites",
						className: showFavoritesBar ? "browserMenuItemChecked" : "",
						onClickFunc: () =>
							desktopEventDispatch({
								type: "ClassicyAppBrowserSetShowFavoritesBar",
								showFavoritesBar: !showFavoritesBar,
							}),
					},
				],
			},
		],
		[quitApp, openSettings, showFavoritesBar, desktopEventDispatch],
	);

	return (
		<ClassicyApp
			id={appId}
			name={appName}
			icon={appIcon}
			defaultWindow={"browser"}
		>
			{showSettings && (
				<ClassicyWindow
					id={"browser_settings"}
					title={"Settings"}
					appId={appId}
					closable={true}
					resizable={false}
					zoomable={false}
					scrollable={false}
					collapsable={false}
					initialSize={[350, 0]}
					initialPosition={[250, 150]}
					appMenu={appMenu}
					onCloseFunc={() => setShowSettings(false)}
				>
					<div className="browserSettings">
						<ClassicyControlGroup label="TimeMachine Proxy">
							<ClassicyCheckbox
								id="proxy_enabled"
								checked={settingsForm.enabled}
								label="Enable TimeMachine Proxy"
								onClickFunc={(checked) =>
									setSettingsForm((s) => ({ ...s, enabled: checked }))
								}
							/>
						</ClassicyControlGroup>
						<ClassicyControlGroup label="Connection" columns={true}>
							<div className="browserSettingsRow">
								<ClassicyControlLabel label="Protocol:" />
								<div
									className="browserSettingsProtocol"
									role="radiogroup"
									aria-label="Protocol"
									onKeyDown={onProtocolKeyDown}
								>
									{PROTOCOL_OPTIONS.map((opt) => (
										<ClassicyBevelButton
											key={opt.value}
											mode="radio"
											on={settingsForm.protocol === opt.value}
											disabled={!settingsForm.enabled}
											onChangeFunc={() =>
												setSettingsForm((s) => ({
													...s,
													protocol: opt.value,
												}))
											}
										>
											{opt.label}
										</ClassicyBevelButton>
									))}
								</div>
							</div>
							<ClassicyInput
								id="proxy_host"
								labelTitle="Host:"
								prefillValue={settingsForm.host}
								disabled={!settingsForm.enabled}
								onChangeFunc={(e) =>
									setSettingsForm((s) => ({
										...s,
										host: e.target.value,
									}))
								}
							/>
							<ClassicyInput
								id="proxy_port"
								labelTitle="Port:"
								prefillValue={String(settingsForm.port)}
								disabled={!settingsForm.enabled}
								onChangeFunc={(e) => {
									const val = parseInt(e.target.value, 10);
									if (!Number.isNaN(val) && val > 0 && val <= 65535) {
										setSettingsForm((s) => ({ ...s, port: val }));
									}
								}}
							/>
							<ClassicyInput
								id="proxy_path"
								labelTitle="Path:"
								prefillValue={settingsForm.path}
								disabled={!settingsForm.enabled}
								onChangeFunc={(e) =>
									setSettingsForm((s) => ({
										...s,
										path: e.target.value,
									}))
								}
							/>
						</ClassicyControlGroup>
						<ClassicyControlGroup label="Archive">
							<ClassicyInput
								id="archive_time"
								labelTitle="Archive Time:"
								prefillValue={settingsForm.archiveTime}
								disabled={!settingsForm.enabled}
								onChangeFunc={(e) =>
									setSettingsForm((s) => ({
										...s,
										archiveTime: e.target.value,
									}))
								}
							/>
							<ClassicyInput
								id="proxy_prefix"
								labelTitle="Proxy Prefix:"
								prefillValue={settingsForm.proxyPrefix}
								disabled={!settingsForm.enabled}
								onChangeFunc={(e) =>
									setSettingsForm((s) => ({
										...s,
										proxyPrefix: e.target.value,
									}))
								}
							/>
						</ClassicyControlGroup>
						<div className="browserSettingsButtons">
							<ClassicyButton onClickFunc={() => setShowSettings(false)}>
								Cancel
							</ClassicyButton>
							<ClassicyButton isDefault={true} onClickFunc={saveSettings}>
								Save
							</ClassicyButton>
						</div>
					</div>
				</ClassicyWindow>
			)}
			{urlError && (
				<ClassicyWindow
					id={"browser_error"}
					title={"Error"}
					appId={appId}
					modal={true}
					type={"error"}
					closable={true}
					resizable={false}
					zoomable={false}
					scrollable={false}
					collapsable={false}
					initialPosition={[200, 200]}
					onCloseFunc={() => setUrlError(false)}
				>
					<p>Please enter a valid URL starting with http:// or https://</p>
					<ClassicyButton onClickFunc={() => setUrlError(false)}>
						OK
					</ClassicyButton>
				</ClassicyWindow>
			)}
			<ClassicyWindow
				id={"browser"}
				title={pageTitle || appName}
				icon={windowIcon}
				appId={appId}
				scrollable={false}
				initialSize={[100, 500]}
				initialPosition={[100, 100]}
				appMenu={appMenu}
				growable={true}
			>
				<div className="browser">
					<div className="browserBar browserToolbar" ref={refToolbar}>
						<div className="browserToolbarInner">
							<div className="browserToolbarControls">
								<div className="browserNavButtons">
									<ClassicyButton onClickFunc={goBack} disabled={!canGoBack}>
										<div
											className={`browserNavButtonContent browserHoverSwap${!canGoBack ? " browserNavButtonContentDisabled" : ""}`}
										>
											<img
												src={
													ClassicyIcons.applications.internetExplorer.backward
												}
												className="browserIconDefault"
												alt="Back"
											/>
											<img
												src={
													ClassicyIcons.applications.internetExplorer.backwardOn
												}
												className="browserIconHover"
												alt="Back Hover"
											/>
											{!isCompact && (
												<ClassicyControlLabel label="Back"></ClassicyControlLabel>
											)}
										</div>
									</ClassicyButton>
									<ClassicyButton
										buttonSize="medium"
										onClickFunc={goForward}
										disabled={!canGoForward}
									>
										<div
											className={`browserNavButtonContent browserHoverSwap${!canGoForward ? " browserNavButtonContentDisabled" : ""}`}
										>
											<img
												src={
													ClassicyIcons.applications.internetExplorer.forward
												}
												className="browserIconDefault"
												alt="Forward"
											/>
											<img
												src={
													ClassicyIcons.applications.internetExplorer.forwardOn
												}
												className="browserIconHover"
												alt="Forward Hover"
											/>
											{!isCompact && (
												<ClassicyControlLabel label="Forward"></ClassicyControlLabel>
											)}
										</div>
									</ClassicyButton>
								</div>
								<div className="browserAddressBar">
									{!isCompact && <ClassicyControlLabel label="Address:" />}
									<ClassicyInput
										id={"browserAddress"}
										prefillValue={addressBarValue}
										onChangeFunc={(e) => setAddressBarValue(e.target.value)}
										backgroundColor="white"
										onEnterFunc={goTo}
									></ClassicyInput>
								</div>
								<ClassicyButton onClickFunc={() => goTo(undefined)}>
									<div className="browserNavButtonContent browserHoverSwap">
										<img
											src={ClassicyIcons.applications.internetExplorer.refresh}
											className="browserIconDefault"
											alt="Go"
										/>
										<img
											src={
												ClassicyIcons.applications.internetExplorer.refreshOn
											}
											className="browserIconHover"
											alt="Go Hover"
										/>
										{!isCompact && (
											<ClassicyControlLabel label="Go"></ClassicyControlLabel>
										)}
									</div>
								</ClassicyButton>
								<ClassicyButton onClickFunc={() => goTo(homePage.url)}>
									<div className="browserNavButtonContent browserHoverSwap">
										<img
											src={
												ClassicyIcons.applications.internetExplorer.documentHome
											}
											className="browserIconDefault"
											alt={homePage.label}
										/>
										<img
											src={
												ClassicyIcons.applications.internetExplorer.documentHome
											}
											className="browserIconHover"
											alt={`${homePage.label} Hover`}
										/>
										{!isCompact && (
											<ClassicyControlLabel label="Home"></ClassicyControlLabel>
										)}
									</div>
								</ClassicyButton>
							</div>
						</div>
						<img
							src={
								isLoading
									? ClassicyIcons.applications.internetExplorer.loaderAnimated
									: ClassicyIcons.applications.internetExplorer.loader
							}
							className="browserLoaderIcon"
							alt="Loader"
						/>
					</div>
					{showFavoritesBar && (
						<div className="browserBar browserFavoritesBar">
							<ClassicyControlLabel label="Favorites: "></ClassicyControlLabel>
							{favorites.map((fav) => (
								<ClassicyButton
									key={fav.id}
									onClickFunc={() => goTo(fav.url)}
									buttonSize="small"
								>
									<div className="browserNavButtonContent">
										<img src={fav.icon} alt={fav.title} />
										{!isCompact && (
											<ClassicyControlLabel
												label={fav.title}
												labelSize="small"
											></ClassicyControlLabel>
										)}
									</div>
								</ClassicyButton>
							))}
						</div>
					)}
					<div className="browserContents">
						<ShadowContent
							html={htmlContent}
							onLinkClick={handleContentClick}
						/>
					</div>
					<div className="browserStatusBar">{statusText}</div>
				</div>
			</ClassicyWindow>
		</ClassicyApp>
	);
};
